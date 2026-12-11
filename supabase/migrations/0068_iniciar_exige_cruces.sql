-- 0068: a carrera cannot be STARTED without its schedule. Until now the database let the coordinator start a carrera with no cruces (the screen only
-- warned), and then there was nothing for the bases to play. Enabling stays as it was (the schedule is written after the accounts are ready);
-- only `start` asks for at least one cruce. The rest of event_action is the one of 0036, unchanged.

create or replace function public.event_action(p_event uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare cur text; test boolean;
begin
  if not public.is_admin() then
    raise exception 'Solo el coordi puede cambiar el estado de la carrera.';
  end if;
  select phase, is_test into cur, test from public.events where id = p_event for update;
  if cur is null then raise exception 'La carrera no existe.'; end if;

  if p_action = 'enable' then
    if cur <> 'disabled' then raise exception 'La carrera ya está habilitada.'; end if;
    if exists (select 1 from public.events where is_active and id <> p_event) then
      raise exception 'Ya hay otra carrera activa: deshabilítala o finalízala primero.';
    end if;
    update public.events set phase = 'enabled' where id = p_event; -- the completeness check runs here
  elsif p_action = 'start' then
    if cur <> 'enabled' then raise exception 'Solo se puede iniciar una carrera habilitada.'; end if;
    if not exists (select 1 from public.matches where event_id = p_event) then
      raise exception 'Arma los cruces antes de iniciar la carrera: sin cronograma las bases no tienen qué jugar.';
    end if;
    update public.events set phase = 'started' where id = p_event;
  elsif p_action = 'finish' then
    if cur <> 'started' then raise exception 'Solo se puede terminar una carrera iniciada.'; end if;
    update public.events set phase = 'finished' where id = p_event;
  elsif p_action = 'archive' then
    if cur <> 'finished' then raise exception 'Solo se puede finalizar una carrera terminada.'; end if;
    update public.events set phase = 'archived' where id = p_event; -- to the history, with all its data
  elsif p_action = 'reopen' then
    if cur <> 'archived' then raise exception 'Solo se puede reabrir una carrera finalizada.'; end if;
    if exists (select 1 from public.events where is_active and id <> p_event) then
      raise exception 'Ya hay otra carrera activa: deshabilítala o finalízala primero.';
    end if;
    update public.events set phase = 'finished' where id = p_event;
  elsif p_action = 'disable' then
    if cur = 'started' then raise exception 'Termina la carrera antes de deshabilitarla.'; end if;
    if cur = 'disabled' then raise exception 'La carrera ya está deshabilitada.'; end if;
    if cur = 'archived' then raise exception 'Una carrera finalizada está en el historial: reábrela primero.'; end if;
    update public.events set phase = 'disabled' where id = p_event; -- back to configuration: archives a copy and resets the progress (0020, 0023, 0028)
  elsif p_action = 'reset' then
    if cur <> 'finished' and not (test and cur in ('enabled', 'started')) then
      raise exception 'Para reiniciar, primero termina la carrera.';
    end if;
    perform public.reset_event_progress(p_event); -- no history: this is for tests
    if cur = 'finished' then
      update public.events set phase = 'enabled' where id = p_event;
    elsif cur = 'started' then
      update public.events set phase = 'finished' where id = p_event;
      update public.events set phase = 'enabled' where id = p_event;
    end if;
  else
    raise exception 'Acción desconocida.';
  end if;
end;
$$;
revoke all on function public.event_action(uuid, text) from public, anon;
grant execute on function public.event_action(uuid, text) to authenticated;
