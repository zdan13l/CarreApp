-- CarreApp · migración 0069: el centro de avisos del coordi.
-- Hasta ahora un aviso siempre iba atado a un cruce (alerts.match_id obligatorio): el coordi no podía hablarle a TODAS las bases, a TODOS los
-- grupos, a una base o a un grupo en concreto sin buscar un cruce. Ahora un aviso tiene un destinatario (alerts.audience):
--   match      el de siempre: los dos grupos de un cruce, o solo uno (team_id), o la base de ese cruce (target = 'base')
--   all_teams  los corredores de TODOS los grupos de la carrera
--   all_bases  los inductores de TODAS las bases de la carrera
--   team       los corredores de UN grupo (team_id)
--   base       los inductores de UNA base (base_id)
-- Además cada teléfono puede confirmar «Entendido» (alert_acks) y el aviso guarda a cuántas personas se envió (alerts.recipients), para que
-- el coordi vea «3 de 4 entendieron». Los avisos que ya existen siguen siendo audience = 'match', sin cambios.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.alerts alter column match_id drop not null;
alter table public.alerts add column if not exists audience text not null default 'match'
  check (audience in ('match', 'all_teams', 'all_bases', 'team', 'base'));
alter table public.alerts add column if not exists base_id uuid references public.bases (id) on delete cascade;
alter table public.alerts add column if not exists recipients int not null default 0;

alter table public.alerts drop constraint if exists alerts_audience_shape;
alter table public.alerts add constraint alerts_audience_shape check (
  (audience = 'match' and match_id is not null)
  or (audience = 'all_teams' and match_id is null and target = 'groups')
  or (audience = 'all_bases' and match_id is null and target = 'base')
  or (audience = 'team' and match_id is null and team_id is not null and target = 'groups')
  or (audience = 'base' and match_id is null and base_id is not null and target = 'base')
);
create index if not exists alerts_event_created on public.alerts (event_id, created_at desc);

-- Quién es corredor / inductor de una carrera (SECURITY DEFINER: las políticas no deben depender de qué filas ve cada quien).
create or replace function public.is_runner_in_event(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.team_runners tr join public.teams t on t.id = tr.team_id
    where tr.user_id = auth.uid() and t.event_id = p_event
  );
$$;
create or replace function public.is_staff_in_event(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.base_staff bs join public.bases b on b.id = bs.base_id
    where bs.user_id = auth.uid() and b.event_id = p_event
  );
$$;
revoke all on function public.is_runner_in_event(uuid) from public, anon;
revoke all on function public.is_staff_in_event(uuid) from public, anon;
grant execute on function public.is_runner_in_event(uuid) to authenticated;
grant execute on function public.is_staff_in_event(uuid) to authenticated;

-- El grupo / la base de un aviso tienen que ser de la carrera del aviso (y, en un aviso de cruce, el grupo juega ese cruce).
create or replace function public.alerts_team_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.audience = 'match' then
    if new.team_id is not null and not exists (
      select 1 from public.matches m where m.id = new.match_id and new.team_id in (m.team_a, m.team_b)
    ) then
      raise exception 'Ese grupo no juega este cruce.';
    end if;
  elsif new.audience = 'team' then
    if not exists (select 1 from public.teams t where t.id = new.team_id and t.event_id = new.event_id) then
      raise exception 'Ese grupo no es de esta carrera.';
    end if;
  elsif new.audience = 'base' then
    if not exists (select 1 from public.bases b where b.id = new.base_id and b.event_id = new.event_id) then
      raise exception 'Esa base no es de esta carrera.';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.alerts_team_check() from public, anon, authenticated;

drop policy if exists alerts_read on public.alerts;
create policy alerts_read on public.alerts for select to authenticated
  using (
    public.is_admin()
    or (audience = 'match' and (
      (target = 'groups' and public.is_runner_of_match(match_id) and (team_id is null or public.is_runner_of_team(team_id)))
      or public.is_staff_of_match(match_id)
    ))
    or (audience = 'all_teams' and public.is_runner_in_event(event_id))
    or (audience = 'all_bases' and public.is_staff_in_event(event_id))
    or (audience = 'team' and public.is_runner_of_team(team_id))
    or (audience = 'base' and public.is_staff_of_base(base_id))
  );

-- Una base sigue avisando solo a los grupos de SU cruce: nunca a todos ni a otra base.
drop policy if exists alerts_base_insert on public.alerts;
create policy alerts_base_insert on public.alerts for insert to authenticated
  with check (
    audience = 'match'
    and public.staff_can_act(match_id)
    and target = 'groups'
    and event_id = (select m.event_id from public.matches m where m.id = match_id)
  );

-- La notificación: a quién llega según el destinatario. El aviso guarda cuántas personas recibieron.
create or replace function public.alerts_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m public.matches;
  users jsonb;
  title text := 'Aviso del coordi';
begin
  if new.audience = 'all_teams' then
    select coalesce(jsonb_agg(distinct tr.user_id), '[]'::jsonb) into users
      from public.team_runners tr join public.teams t on t.id = tr.team_id where t.event_id = new.event_id;
  elsif new.audience = 'all_bases' then
    select coalesce(jsonb_agg(distinct bs.user_id), '[]'::jsonb) into users
      from public.base_staff bs join public.bases b on b.id = bs.base_id where b.event_id = new.event_id;
  elsif new.audience = 'team' then
    select coalesce(jsonb_agg(distinct user_id), '[]'::jsonb) into users from public.team_runners where team_id = new.team_id;
  elsif new.audience = 'base' then
    select coalesce(jsonb_agg(distinct user_id), '[]'::jsonb) into users from public.base_staff where base_id = new.base_id;
  else
    select * into m from public.matches where id = new.match_id;
    if new.target = 'base' then
      select coalesce(jsonb_agg(distinct user_id), '[]'::jsonb) into users from public.base_staff where base_id = m.base_id;
    else
      select coalesce(jsonb_agg(distinct user_id), '[]'::jsonb) into users
        from public.team_runners
        where case when new.team_id is not null then team_id = new.team_id else team_id in (m.team_a, m.team_b) end;
      title := 'Aviso: ¡apúrense!';
    end if;
  end if;
  update public.alerts set recipients = jsonb_array_length(users) where id = new.id;
  perform public.push_send(jsonb_build_array(jsonb_build_object(
    'user_ids', users, 'title', title, 'body', new.message, 'tag', 'alert-' || new.id
  )));
  return new;
end;
$$;
revoke all on function public.alerts_push() from public, anon, authenticated;

-- «Entendido»: cada persona confirma el aviso que ve (solo los suyos); el coordi ve todas las confirmaciones.
create table if not exists public.alert_acks (
  alert_id   uuid not null references public.alerts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alert_id, user_id)
);
alter table public.alert_acks enable row level security;
drop policy if exists alert_acks_read on public.alert_acks;
create policy alert_acks_read on public.alert_acks for select to authenticated
  using (public.is_admin() or user_id = auth.uid());
drop policy if exists alert_acks_insert on public.alert_acks;
create policy alert_acks_insert on public.alert_acks for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.alerts a where a.id = alert_id)); -- the alert must be one this person can read
alter publication supabase_realtime add table public.alert_acks;
