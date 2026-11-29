-- CarreApp · migración 0050: eliminar un comité del catálogo.
--  * Un comité que ya tiene personas en sus pasaportes (como comité principal o como uno de los extra) NO se elimina: su historia se conserva y solo
--    se puede quitar para que deje de ofrecerse (committees.active = false).
--  * Uno sin nadie se elimina de verdad: sale del catálogo, de las carreras donde participaba (event_committees, con sus sellos por inducción, que se
--    sueltan solos desde la 0040) y se borran las palabras que tenía en cada inducción (term_committees).
-- Ejecutar completo en Supabase > SQL Editor.

create or replace function public.committees_delete_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (
    select 1 from public.passport_records r
     where r.committee = old.key or old.key = any (r.extra_committees)
  ) then
    raise exception 'El comité % tiene personas en sus pasaportes: no se elimina, solo se puede quitar para que deje de ofrecerse.', old.name;
  end if;
  return old;
end;
$$;
revoke all on function public.committees_delete_guard() from public, anon, authenticated;
drop trigger if exists committees_delete_guard on public.committees;
create trigger committees_delete_guard before delete on public.committees
  for each row execute function public.committees_delete_guard();

create or replace function public.committees_delete_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.term_committees where committee = old.key;
  return null;
end;
$$;
revoke all on function public.committees_delete_words() from public, anon, authenticated;
drop trigger if exists committees_delete_words on public.committees;
create trigger committees_delete_words after delete on public.committees
  for each row execute function public.committees_delete_words();
