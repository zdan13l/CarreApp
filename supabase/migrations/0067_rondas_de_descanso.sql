-- 0067: rest rounds. The Carrera is physically heavy, so the coordinator can mark a round as a rest: in EVERY base of that round there is no barra and
-- no minigame, only the question. A cruce of a rest round is finished with that one point.
-- The rest belongs to the round (not to a base nor to one cruce): events.rest_rounds holds the round numbers.

alter table public.events add column if not exists rest_rounds int[] not null default '{}';

-- ============================================================ only the question can be scored in a rest round (nobody, not even to void it)
create or replace function public.validate_score() returns trigger
language plpgsql security definer set search_path = public as $$
declare m public.matches;
begin
  select * into m from public.matches where id = new.match_id;
  if new.voided and not public.is_admin() then
    raise exception 'Solo el coordinador puede invalidar un ítem.';
  end if;
  if new.winner_team_id is not null and new.winner_team_id not in (m.team_a, m.team_b) then
    raise exception 'El ganador debe ser uno de los dos grupos del enfrentamiento.';
  end if;
  if new.item <> 'pregunta' and exists (select 1 from public.events e where e.id = m.event_id and m.round_number = any (e.rest_rounds)) then
    raise exception 'En una ronda de descanso solo se juega la pregunta.';
  end if;
  if tg_op = 'INSERT' then
    if not public.is_admin() and exists (
      select 1 from public.matches earlier
      where earlier.base_id = m.base_id
        and earlier.round_number < m.round_number
        and earlier.status <> 'finished'
    ) then
      raise exception 'Primero termina de calificar la ronda anterior de tu base.';
    end if;
    if not public.is_admin() and m.arrived_at is null then
      raise exception 'Primero confirma que llegaron los dos grupos a tu base.';
    end if;
    new.awarded_by := auth.uid();
    new.awarded_at := now();
  end if;
  return new;
end;
$$;

-- ============================================================ a cruce is finished with its three items, or with one in a rest round
create or replace function public.after_score_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_match uuid := coalesce(new.match_id, old.match_id);
  v_count int;
  v_needed int;
begin
  -- The match is already gone (it is being deleted, e.g. with its whole Carrera): there is nothing to record.
  if tg_op = 'DELETE' and not exists (select 1 from public.matches where id = v_match) then
    return null;
  end if;
  -- Only "who scored it" changed (e.g. the inductor was deleted: awarded_by -> null): nothing to record.
  if tg_op = 'UPDATE'
     and old.winner_team_id is not distinct from new.winner_team_id
     and old.voided is not distinct from new.voided then
    return null;
  end if;

  insert into public.score_audit
    (match_id, item, action, old_winner, new_winner, old_voided, new_voided, changed_by)
  values (
    v_match,
    coalesce(new.item, old.item),
    lower(tg_op),
    old.winner_team_id,
    new.winner_team_id,
    old.voided,
    new.voided,
    auth.uid()
  );

  select count(*) into v_count from public.match_scores where match_id = v_match;
  select case when m.round_number = any (e.rest_rounds) then 1 else 3 end into v_needed
    from public.matches m join public.events e on e.id = m.event_id where m.id = v_match;
  update public.matches m
     set status = case when v_count >= v_needed then 'finished'
                       when v_count >= 1 or m.arrived_at is not null then 'in_progress'
                       else 'pending' end::public.match_status,
         finished_at = case when v_count >= v_needed then coalesce(m.finished_at, now()) else null end
   where m.id = v_match;
  return null;
end;
$$;

-- ============================================================ a round that already has points keeps being what it was
create or replace function public.rest_rounds_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (
    select 1 from public.matches m join public.match_scores s on s.match_id = m.id
     where m.event_id = new.id and (m.round_number = any (new.rest_rounds)) <> (m.round_number = any (old.rest_rounds))
  ) then
    raise exception 'Esa ronda ya tiene puntos: no se puede cambiar su descanso.';
  end if;
  return new;
end;
$$;
revoke all on function public.rest_rounds_guard() from public, anon, authenticated;

drop trigger if exists events_rest_rounds_guard on public.events;
create trigger events_rest_rounds_guard before update of rest_rounds on public.events
  for each row execute function public.rest_rounds_guard();
