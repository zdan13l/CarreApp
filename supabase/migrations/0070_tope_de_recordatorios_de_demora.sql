-- 0070 — Tope de recordatorios de demora.
-- check_delays() corre cada 30 s y repetía el aviso «Llevas X min en el traslado» a cada grupo atrasado en CADA corrida, sin fin: si un grupo
-- no se presentaba, el otro grupo del cruce (que sí llegó) recibía el aviso sin parar hasta que el coordi anulaba el cruce. Ahora cada grupo
-- atrasado recibe el aviso al pasarse del tiempo y se le recuerda cada 2 minutos, como máximo 4 veces en total (a los 0, 2, 4 y 6 minutos de
-- retraso). Después el teléfono calla; el coordi ve el caso en la campana de bases sin confirmar y decide.
--
-- `delay_reminders` guarda cuántos recordatorios se enviaron por (cruce, grupo). Se limpia sola: check_delays() borra lo que ya no aplica
-- (el cruce ya no está pendiente, ya hay llegada confirmada o la carrera dejó de estar iniciada, por ejemplo tras un reinicio).
-- Sin políticas de lectura: solo la función (security definer) la toca.

create table if not exists public.delay_reminders (
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  sent int not null default 0,
  last_at timestamptz not null default now(),
  primary key (match_id, team_id)
);
alter table public.delay_reminders enable row level security;
revoke all on public.delay_reminders from anon, authenticated;

create or replace function public.check_delays() returns void
language plpgsql security definer set search_path = public as $$
declare
  items jsonb := '[]'::jsonb;
  r record;
  max_reminders constant int := 4;
  gap constant interval := interval '105 seconds'; -- cada 2 min con holgura para el reloj de 30 s
begin
  -- lo que ya no aplica se olvida: así un grupo que vuelve a atrasarse (o una carrera reiniciada) empieza de cero
  delete from public.delay_reminders d
  using public.matches m, public.events e
  where m.id = d.match_id and e.id = m.event_id
    and (e.phase <> 'started' or m.status <> 'pending' or m.arrived_at is not null);

  for r in
    select m.id as match_id, b.name as base_name, t.team_id,
           floor(extract(epoch from (now() - s.at)) / 60)::int as elapsed,
           coalesce(bt.minutes, e.max_travel_minutes) as max_min,
           dr.sent as already_sent, dr.last_at
    from public.matches m
    join public.events e on e.id = m.event_id and e.phase = 'started'
    join public.bases b on b.id = m.base_id
    cross join lateral (values (m.team_a), (m.team_b)) as t(team_id)
    join lateral (
      select pm.* from public.matches pm
      where pm.event_id = m.event_id and pm.round_number < m.round_number
        and (pm.team_a = t.team_id or pm.team_b = t.team_id)
      order by pm.round_number desc limit 1
    ) p on true
    left join public.round_rotations rr on rr.event_id = m.event_id and rr.round_number = p.round_number
    cross join lateral (select greatest(p.finished_at, coalesce(rr.created_at, p.finished_at)) as at) s
    left join public.base_travel_times bt on bt.from_base_id = p.base_id and bt.to_base_id = m.base_id
    left join public.delay_reminders dr on dr.match_id = m.id and dr.team_id = t.team_id
    where m.status = 'pending' and m.arrived_at is null
      and p.status = 'finished' and p.finished_at is not null
      and p.base_id <> m.base_id   -- a group that stays at its base does not walk: it cannot be late
      and p.round_number = m.round_number - 1   -- a group that rested a round has no walking deadline
      and now() - s.at >= make_interval(mins => coalesce(bt.minutes, e.max_travel_minutes))
      and (dr.match_id is null or (dr.sent < max_reminders and now() - dr.last_at >= gap))
  loop
    items := items || jsonb_build_array(jsonb_build_object(
      'user_ids', (select coalesce(jsonb_agg(user_id), '[]'::jsonb) from public.team_runners where team_id = r.team_id),
      'title', format('Llevas %s min en el traslado', r.elapsed),
      'body', format('Apúrate hacia %s (máximo %s min). Si ya llegaste, avísale a la base.', r.base_name, r.max_min),
      'tag', 'late-' || r.match_id || '-' || r.team_id
    ));
    insert into public.delay_reminders (match_id, team_id, sent, last_at)
    values (r.match_id, r.team_id, 1, now())
    on conflict (match_id, team_id) do update set sent = public.delay_reminders.sent + 1, last_at = now();
  end loop;

  if jsonb_array_length(items) > 0 then
    perform public.push_send(items);
  end if;
end;
$$;
revoke all on function public.check_delays() from public, anon, authenticated;
