-- CarreApp · migración 0063: grupos de hasta tres, quien deja de ser coordi vuelve a correr y la subtemática de cada inductor sigue a Temática.
--  * Un grupo ya no es «de dos»: puede tener una, dos o tres personas (antes la base rechazaba la tercera).
--  * La única persona que no corre es el coordi de la carrera. La 0062 le ponía el papel «coordinator» a quien pasaba a serlo, pero no se lo
--    quitaba a quien dejaba de serlo, que se quedaba sin correr. Ahora vuelve a ser corredor.
--  * La subtemática de cada inductor se decide en Temática (a cada grupo de carreras le toca una). Cambiar esa asignación (o mover una carrera de
--    grupo) la actualiza en los registros de las carreras que todavía no terminan: ya no se elige persona por persona.
-- Ejecutar completo en Supabase > SQL Editor.

-- ---------- grupos de hasta tres ----------
create or replace function public.validate_passport_record() returns trigger
language plpgsql security definer set search_path = public as $$
declare ev_term uuid;
begin
  if new.team_id is not null then
    select e.term_id into ev_term from public.teams t join public.events e on e.id = t.event_id where t.id = new.team_id;
    if ev_term is not null and ev_term <> new.term_id then
      raise exception 'Ese grupo es de una Carrera de otro semestre.';
    end if;
    if (select count(*) from public.passport_records r where r.team_id = new.team_id and r.id <> new.id) >= 3 then
      raise exception 'Un grupo tiene como máximo tres personas.';
    end if;
  end if;
  if new.base_id is not null then
    select e.term_id into ev_term from public.bases b join public.events e on e.id = b.event_id where b.id = new.base_id;
    if ev_term is not null and ev_term <> new.term_id then
      raise exception 'Esa base es de una Carrera de otro semestre.';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.validate_passport_record() from public, anon, authenticated;

-- ---------- solo el coordi de la carrera no corre ----------
create or replace function public.sync_event_coordinator(p_term uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  ev record;
  pick uuid;
begin
  for ev in select e.id, e.coordinator_id from public.events e where e.term_id = p_term loop
    select r.passport_id into pick
      from public.passport_records r
     where r.term_id = p_term and not r.disabled
       and ((r.committee = 'carrera' and r.committee_lead) or 'carrera' = any (r.extra_leads))
     order by (r.passport_id = ev.coordinator_id) desc, r.created_at, r.id
     limit 1;
    if pick is distinct from ev.coordinator_id then
      update public.events set coordinator_id = pick where id = ev.id;
      -- whoever stops being the coordi runs again
      update public.passport_records r set role = 'runner'
       where r.passport_id = ev.coordinator_id and r.term_id = p_term and r.role = 'coordinator'
         and not exists (select 1 from public.events e where e.term_id = p_term and e.coordinator_id = r.passport_id);
    end if;
    if pick is not null then
      update public.passport_records set role = 'coordinator', team_id = null, base_id = null
       where passport_id = pick and term_id = p_term and role <> 'coordinator';
    end if;
  end loop;
end;
$$;
revoke all on function public.sync_event_coordinator(uuid) from public, anon, authenticated;

-- the ones that were left as «coordinator» without being the coordi
update public.passport_records r set role = 'runner'
 where r.role = 'coordinator'
   and exists (select 1 from public.events e where e.term_id = r.term_id)
   and not exists (select 1 from public.events e where e.term_id = r.term_id and e.coordinator_id = r.passport_id);

-- ---------- la subtemática sigue a Temática ----------
-- Only the carreras that have not finished: what a past carrera printed in the passports does not change. A career the theme has no subtheme for
-- keeps the one it had.
create or replace function public.sync_record_cultures(p_theme text) returns void
language sql security definer set search_path = public as $$
  update public.passport_records r set culture = public.career_culture(p_theme, r.career)
   where r.term_id in (
           select t.id from public.terms t
            where t.theme = p_theme and exists (select 1 from public.events e where e.term_id = t.id and e.phase in ('disabled', 'enabled', 'started')))
     and public.career_culture(p_theme, r.career) is not null
     and r.culture is distinct from public.career_culture(p_theme, r.career)
$$;
revoke all on function public.sync_record_cultures(text) from public, anon, authenticated;

create or replace function public.group_cultures_sync_records() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.sync_record_cultures(old.theme_key);
  else
    perform public.sync_record_cultures(new.theme_key);
  end if;
  return null;
end;
$$;
revoke all on function public.group_cultures_sync_records() from public, anon, authenticated;
drop trigger if exists group_cultures_sync_records on public.group_cultures;
create trigger group_cultures_sync_records after insert or update or delete on public.group_cultures
  for each row execute function public.group_cultures_sync_records();

-- a career that moves to another group takes that group's subtheme
create or replace function public.careers_sync_records() returns trigger
language plpgsql security definer set search_path = public as $$
declare t record;
begin
  for t in select distinct te.theme from public.terms te join public.events e on e.term_id = te.id where e.phase in ('disabled', 'enabled', 'started') loop
    perform public.sync_record_cultures(t.theme);
  end loop;
  return null;
end;
$$;
revoke all on function public.careers_sync_records() from public, anon, authenticated;
drop trigger if exists careers_sync_records on public.careers;
create trigger careers_sync_records after update of group_id on public.careers
  for each row execute function public.careers_sync_records();

-- the carreras being prepared today
do $$
declare t record;
begin
  for t in select distinct te.theme from public.terms te join public.events e on e.term_id = te.id where e.phase in ('disabled', 'enabled', 'started') loop
    perform public.sync_record_cultures(t.theme);
  end loop;
end;
$$;
