-- CarreApp · migración 0083: los hitos chistosos («Los osos»). Al guardarse la llegada (0077, 0079) se anota además:
--   lost-barra / lost-pregunta / lost-minijuego  su grupo fue el que más perdió de esa prueba (si hay empate, todos los empatados)
--   swept   su grupo perdió algún cruce 3 a 0
--   bottom  su grupo quedó entre los tres últimos de la tabla (nunca uno del podio)
--   late    algún cruce de su grupo empezó tarde (la misma cuenta de «punctual»)
-- Y a quien atendió una base:
--   express  sus cruces fueron los más cortos en promedio, de la llegada al último punto (un cruce con una prueba anulada no cuenta)
--   stayed   sus cruces fueron los más largos en promedio (si todas las bases tardan igual, no hay ni rápida ni lenta)
--   intense  fue la base que más veces apuró a los grupos
--   woken    el coordi le tuvo que mandar un afán a la base
--   var      hubo que corregir o borrar algún punto de sus cruces (lo contrario de «judge»)
-- También se anotan las Carreras que ya estaban finalizadas. Ejecutar completo en Supabase > SQL Editor.

create or replace function public.save_passport_results(p_event uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  select term_id into t from public.events where id = p_event and not is_test;
  if t is null then return; end if;
  -- a Carrera that was never played leaves nothing
  if not exists (select 1 from public.matches where event_id = p_event and status = 'finished') then return; end if;

  with standings as (
    select tm.id, tm.name, rank() over (order by count(s.id) desc) as place, rank() over (order by count(s.id)) as from_last, count(*) over () as teams
      from public.teams tm left join public.match_scores s on s.winner_team_id = tm.id
     where tm.event_id = p_event group by tm.id, tm.name
  ), games as (
    select side.me as team_id,
           jsonb_agg(jsonb_build_object('round', m.round_number, 'base', b.name, 'rival', r.name,
             'outcome', case when score.mine > score.theirs then 'won' when score.mine < score.theirs then 'lost' else 'draw' end) order by m.round_number) as list,
           bool_or(score.mine >= 3) as swept, bool_or(score.theirs >= 3) as trampled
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
  ), lost as (
    -- the other side of the same count: how many of each kind every group lost (the other group of the cruce won it)
    select s.item::text as item, loser.team_id, rank() over (partition by s.item order by count(*) desc) as place
      from public.match_scores s
      join public.matches m on m.id = s.match_id
     cross join lateral (select case when s.winner_team_id = m.team_a then m.team_b else m.team_a end as team_id) as loser
     where m.event_id = p_event and m.status = 'finished' and s.winner_team_id is not null
     group by s.item, loser.team_id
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
  ), times as (
    -- how long the cruces of each base took (a cruce with a voided item was closed by the coordinator: it does not count)
    select m.base_id, avg(m.finished_at - m.arrived_at) as lasted
      from public.matches m
     where m.event_id = p_event and m.status = 'finished' and m.arrived_at is not null and m.finished_at is not null
       and not exists (select 1 from public.match_scores s where s.match_id = m.id and s.voided)
     group by m.base_id
  ), hurries as (
    -- the alerts each base sent to the groups of its cruces
    select m.base_id, rank() over (order by count(*) desc) as place
      from public.alerts a
      join public.matches m on m.id = a.match_id
      join public.profiles u on u.id = a.created_by and u.role = 'base'
     where a.event_id = p_event and a.target = 'groups'
     group by m.base_id
  ), base_tags as (
    select base_id, 'express' as tag from times where lasted = (select min(lasted) from times) and lasted < (select max(lasted) from times)
    union all
    select base_id, 'stayed' from times where lasted = (select max(lasted) from times) and lasted > (select min(lasted) from times)
    union all
    select base_id, 'intense' from hurries where place = 1
    union all
    select distinct m.base_id, 'woken' from public.alerts a join public.matches m on m.id = a.match_id where a.event_id = p_event and a.target = 'base'
    union all
    select distinct x.base_id, 'var' from public.score_audit a join public.matches x on x.id = a.match_id
     where x.event_id = p_event and a.old_winner is not null
       and (a.action = 'delete' or (a.action = 'update' and a.new_winner is distinct from a.old_winner))
  )
  insert into public.passport_results as x (record_id, event_id, team_name, place, teams, matches, podium, awards)
  select pr.id, p_event, st.name, st.place, (select count(*) from public.teams where event_id = p_event), coalesce(g.list, '[]'::jsonb),
         case when st.id is null then coalesce((select jsonb_agg(jsonb_build_object('place', p.place, 'team', p.name) order by p.place, p.name) from standings p where p.place <= 3), '[]'::jsonb) else '[]'::jsonb end,
         coalesce((select array_agg(i.item order by i.item) from items i where i.team_id = st.id and i.place = 1), '{}')
           || coalesce((select array_agg('lost-' || l.item order by l.item) from lost l where l.team_id = st.id and l.place = 1), '{}')
           || case when g.swept then array['sweep'] else '{}'::text[] end
           || case when g.trampled then array['swept'] else '{}'::text[] end
           -- the last three of the table, never one of the podium
           || case when st.from_last <= 3 and st.place > 3 then array['bottom'] else '{}'::text[] end
           || case when exists (select 1 from walks w where w.team_id = st.id and w.late) then array['late'] else '{}'::text[] end
           || case when st.id in (select team_id from punctual) then array['punctual'] else '{}'::text[] end
           || case when pr.role = 'base' and pr.base_id in (select base_id from judges) then array['judge'] else '{}'::text[] end
           || case when pr.role = 'base' then coalesce((select array_agg(bt.tag order by bt.tag) from base_tags bt where bt.base_id = pr.base_id), '{}') else '{}'::text[] end
    from public.passport_records pr
    left join standings st on pr.role = 'runner' and st.id = pr.team_id
    left join games g on g.team_id = st.id
   where pr.term_id = t and not pr.disabled
  on conflict (record_id) do update set event_id = excluded.event_id, team_name = excluded.team_name, place = excluded.place, teams = excluded.teams,
    matches = excluded.matches, podium = excluded.podium, awards = excluded.awards, saved_at = now();
end;
$$;
revoke all on function public.save_passport_results(uuid) from public, anon, authenticated;

-- the Carreras that were already finished
do $$ begin perform public.save_passport_results(id) from public.events where phase = 'archived'; end $$;
