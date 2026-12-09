-- CarreApp · migración 0062: el coordi de la carrera es quien coordina el comité «Carrera».
--  * Hasta ahora el coordi de la carrera (events.coordinator_id, el que recibe el sello dorado) se elegía aparte, en Coordi y comités, y no tenía
--    nada que ver con el comité Carrera: la pantalla lo mostraba vacío aunque el comité ya tuviera su coordi.
--  * Ahora quien coordina se dice en un solo lugar, los Inductores de la carrera (comité de cada persona y «Coordina el comité»), y la columna se
--    mantiene sola: es la persona que coordina el comité «carrera» en el semestre de esa carrera (sin contar a los deshabilitados). Si coordinan
--    varias, se queda la que ya era (o, si no, la que entró primero). Si nadie lo coordina, queda vacío.
--  * Quien pasa a ser el coordi de la carrera toma el papel «coordinator» en su registro (sin grupo ni base), como antes hacía la pantalla.
--  * Las carreras que ya existen se ponen al día solo donde el comité Carrera ya tiene coordi (no se borra ningún coordi elegido a mano).
-- Ejecutar completo en Supabase > SQL Editor.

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
      if pick is not null then
        update public.passport_records set role = 'coordinator', team_id = null, base_id = null
         where passport_id = pick and term_id = p_term and role <> 'coordinator';
      end if;
    end if;
  end loop;
end;
$$;
revoke all on function public.sync_event_coordinator(uuid) from public, anon, authenticated;

create or replace function public.passport_records_sync_coordinator() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.sync_event_coordinator(old.term_id);
  else
    perform public.sync_event_coordinator(new.term_id);
    if tg_op = 'UPDATE' and old.term_id is distinct from new.term_id then perform public.sync_event_coordinator(old.term_id); end if;
  end if;
  return null;
end;
$$;
revoke all on function public.passport_records_sync_coordinator() from public, anon, authenticated;

drop trigger if exists passport_records_sync_coordinator on public.passport_records;
create trigger passport_records_sync_coordinator after insert or delete or update of term_id, committee, committee_lead, extra_committees, extra_leads, disabled on public.passport_records
  for each row execute function public.passport_records_sync_coordinator();

-- the carreras that already exist: where the committee Carrera has a coordi, that is the coordi of the carrera
do $$
declare t record;
begin
  for t in
    select distinct r.term_id from public.passport_records r
     where not r.disabled and ((r.committee = 'carrera' and r.committee_lead) or 'carrera' = any (r.extra_leads))
  loop
    perform public.sync_event_coordinator(t.term_id);
  end loop;
end;
$$;
