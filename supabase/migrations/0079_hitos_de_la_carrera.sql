-- CarreApp · migración 0079: los hitos que salen de la Carrera. Al guardarse la llegada (0077) se anota además lo que cada persona se ganó:
--   barra / pregunta / minijuego  su grupo fue el que más ganó de esa prueba (si hay empate, todos los empatados)
--   sweep                         su grupo ganó algún cruce 3 a 0
--   punctual                      todos sus traslados entre bases (al menos dos) empezaron a tiempo. La app guarda una sola hora de llegada
--                                 por cruce (la de los dos grupos), así que un rival que llega tarde también hace tarde el cruce
--   judge                         quien atendió una base: ningún punto de sus cruces tuvo que corregirse ni borrarse
-- Se anuncia con el resultado, cuando la Carrera se finaliza. Ejecutar completo en Supabase > SQL Editor.

alter table public.passport_results add column awards text[] not null default '{}';

create or replace function public.save_passport_results(p_event uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  select term_id into t from public.events where id = p_event and not is_test;
  if t is null then return; end if;
  -- a Carrera that was never played leaves nothing
  if not exists (select 1 from public.matches where event_id = p_event and status = 'finished') then return; end if;

  with standings as (
    select tm.id, tm.name, rank() over (order by count(s.id) desc) as place, count(*) over () as teams
      from public.teams tm left join public.match_scores s on s.winner_team_id = tm.id
     where tm.event_id = p_event group by tm.id, tm.name
  ), games as (
    select side.me as team_id,
           jsonb_agg(jsonb_build_object('round', m.round_number, 'base', b.name, 'rival', r.name,
             'outcome', case when score.mine > score.theirs then 'won' when score.mine < score.theirs then 'lost' else 'draw' end) order by m.round_number) as list,
           bool_or(score.mine >= 3) as swept
      from public.matches m
      join public.bases b on b.id = m.base_id
     cross join lateral (values (m.team_a, m.team_b), (m.team_b, m.team_a)) as side(me, other)
      join public.teams r on r.id = side.other
     cross join lateral (
       select count(*) filter (where s.winner_team_id = side.me) as mine, count(*) filter (where s.winner_team_id = side.other) as theirs
         from public.match_scores s where s.match_id = m.id
     ) as score
     where m.event_id = p_event and m.status = 'finished'
     group by side.me
  ), items as (
    -- how many of each kind every group won; the ones with the most (more than none) take the award
    select s.item::text as item, s.winner_team_id as team_id, rank() over (partition by s.item order by count(*) desc) as place
      from public.match_scores s
      join public.matches m on m.id = s.match_id
     where m.event_id = p_event and m.status = 'finished' and s.winner_team_id is not null
     group by s.item, s.winner_team_id
  ), walks as (
    -- every walk from one base to another between two rounds in a row, and whether the cruce started on time (the clock of check_delays)
    select side.me as team_id,
           m.arrived_at - greatest(p.finished_at, coalesce(rr.created_at, p.finished_at)) > make_interval(mins => coalesce(bt.minutes, e.max_travel_minutes)) as late
      from public.matches m
      join public.events e on e.id = m.event_id
     cross join lateral (values (m.team_a), (m.team_b)) as side(me)
      join public.matches p on p.event_id = m.event_id and p.round_number = m.round_number - 1 and side.me in (p.team_a, p.team_b)
      left join public.round_rotations rr on rr.event_id = m.event_id and rr.round_number = p.round_number
      left join public.base_travel_times bt on bt.from_base_id = p.base_id and bt.to_base_id = m.base_id
     where m.event_id = p_event and m.status = 'finished' and p.base_id <> m.base_id and m.arrived_at is not null and p.finished_at is not null
  ), punctual as (
    select team_id from walks group by team_id having count(*) >= 2 and not bool_or(late)
  ), judges as (
    -- a base whose points stayed as it wrote them
    select m.base_id
      from public.matches m
     where m.event_id = p_event and m.status = 'finished'
     group by m.base_id
    having not exists (
      select 1 from public.score_audit a join public.matches x on x.id = a.match_id
       where x.event_id = p_event and x.base_id = m.base_id and a.old_winner is not null
         and (a.action = 'delete' or (a.action = 'update' and a.new_winner is distinct from a.old_winner))
    )
  )
  insert into public.passport_results as x (record_id, event_id, team_name, place, teams, matches, podium, awards)
  select pr.id, p_event, st.name, st.place, (select count(*) from public.teams where event_id = p_event), coalesce(g.list, '[]'::jsonb),
         case when st.id is null then coalesce((select jsonb_agg(jsonb_build_object('place', p.place, 'team', p.name) order by p.place, p.name) from standings p where p.place <= 3), '[]'::jsonb) else '[]'::jsonb end,
         coalesce((select array_agg(i.item order by i.item) from items i where i.team_id = st.id and i.place = 1), '{}')
           || case when g.swept then array['sweep'] else '{}'::text[] end
           || case when st.id in (select team_id from punctual) then array['punctual'] else '{}'::text[] end
           || case when pr.role = 'base' and pr.base_id in (select base_id from judges) then array['judge'] else '{}'::text[] end
    from public.passport_records pr
    left join standings st on pr.role = 'runner' and st.id = pr.team_id
    left join games g on g.team_id = st.id
   where pr.term_id = t and not pr.disabled
  on conflict (record_id) do update set event_id = excluded.event_id, team_name = excluded.team_name, place = excluded.place, teams = excluded.teams,
    matches = excluded.matches, podium = excluded.podium, awards = excluded.awards, saved_at = now();
end;
$$;
revoke all on function public.save_passport_results(uuid) from public, anon, authenticated;

create or replace function public.my_passport_results() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.passport_active(auth.uid()) then coalesce((
    select jsonb_agg(case when x.record_id is null then jsonb_build_object('record_id', r.id, 'announced', false)
      else jsonb_build_object('record_id', r.id, 'announced', true, 'team', x.team_name, 'place', x.place, 'teams', x.teams, 'matches', x.matches, 'podium', x.podium,
        'awards', to_jsonb(x.awards)) end)
      from public.passport_records r
      left join public.passport_results x on x.record_id = r.id
     where r.passport_id = auth.uid()
       and (x.record_id is not null or exists (select 1 from public.events e where e.term_id = r.term_id and not e.is_test and e.phase <> 'archived'))
  ), '[]'::jsonb) end
$$;
revoke all on function public.my_passport_results() from public, anon;
grant execute on function public.my_passport_results() to authenticated;

-- the Carreras that were already finished
do $$ begin perform public.save_passport_results(id) from public.events where phase = 'archived'; end $$;
