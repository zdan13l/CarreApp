-- CarreApp · migración 0077: la llegada en el pasaporte. Cuando el coordi finaliza una Carrera (o la deshabilita después de terminarla) se
-- guarda para cada persona el puesto de su grupo y sus encuentros; para quien no corrió con un grupo, el podio. Antes de eso nadie lo ve.
-- Si la Carrera se reabre o se vuelve a correr, se borra hasta que se finalice otra vez. Se lee solo con my_passport_results().
-- Ejecutar completo en Supabase > SQL Editor.

create table public.passport_results (
  record_id uuid primary key references public.passport_records (id) on delete cascade,
  event_id  uuid references public.events (id) on delete set null,
  team_name text,
  place     int,
  teams     int not null default 0,
  matches   jsonb not null default '[]', -- [{ "round": 1, "base": "Atrio", "rival": "Fénix", "outcome": "won" | "lost" | "draw" }]
  podium    jsonb not null default '[]', -- [{ "place": 1, "team": "Fénix" }]
  saved_at  timestamptz not null default now()
);
create index passport_results_event_idx on public.passport_results (event_id);
alter table public.passport_results enable row level security;
revoke all on public.passport_results from public, anon, authenticated;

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
             'outcome', case when score.mine > score.theirs then 'won' when score.mine < score.theirs then 'lost' else 'draw' end) order by m.round_number) as list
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
  )
  insert into public.passport_results as x (record_id, event_id, team_name, place, teams, matches, podium)
  select pr.id, p_event, st.name, st.place, (select count(*) from public.teams where event_id = p_event), coalesce(g.list, '[]'::jsonb),
         case when st.id is null then coalesce((select jsonb_agg(jsonb_build_object('place', p.place, 'team', p.name) order by p.place, p.name) from standings p where p.place <= 3), '[]'::jsonb) else '[]'::jsonb end
    from public.passport_records pr
    left join standings st on pr.role = 'runner' and st.id = pr.team_id
    left join games g on g.team_id = st.id
   where pr.term_id = t and not pr.disabled
  on conflict (record_id) do update set event_id = excluded.event_id, team_name = excluded.team_name, place = excluded.place, teams = excluded.teams,
    matches = excluded.matches, podium = excluded.podium, saved_at = now();
end;
$$;
revoke all on function public.save_passport_results(uuid) from public, anon, authenticated;

create or replace function public.events_archive_results() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.phase = 'archived' or (old.phase = 'finished' and new.phase = 'disabled') then
    perform public.save_passport_results(new.id);
  elsif old.phase = 'archived' or new.phase = 'started' or (old.phase = 'finished' and new.phase = 'enabled') then
    delete from public.passport_results where event_id = new.id; -- reopened, reset or being run again: nothing is announced
  end if;
  return null;
end;
$$;
revoke all on function public.events_archive_results() from public, anon, authenticated;

-- AFTER triggers run in alphabetical order: this one reads the scores before events_reset_on_deactivate clears them
create trigger events_archive_results after update on public.events
  for each row when (old.phase is distinct from new.phase) execute function public.events_archive_results();

-- the records of whoever asks: announced with their result, or still to be announced. An induction with no Carrera of its own brings no row.
create or replace function public.my_passport_results() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.passport_active(auth.uid()) then coalesce((
    select jsonb_agg(case when x.record_id is null then jsonb_build_object('record_id', r.id, 'announced', false)
      else jsonb_build_object('record_id', r.id, 'announced', true, 'team', x.team_name, 'place', x.place, 'teams', x.teams, 'matches', x.matches, 'podium', x.podium) end)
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
