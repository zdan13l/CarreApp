-- CarreApp · migración 0061: un sello subido para las bases lleva una subtemática de SU carrera.
--  * Antes (0034) la «cultura» de un sello subido solo podía ser una de las cinco de Mitologías (egipcia, nórdica, griega, mexicana, china) u
--    «otra»: en la carrera de prueba (temática Frutería) el formulario ofrecía las culturas de Mitologías, que no son suyas.
--  * Ahora es la clave de una subtemática de la temática de esa carrera (theme_cultures), u «otra» (ninguna). Lo revisa un trigger al subir o al
--    cambiar el sello; los sellos que ya existen no cambian.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.custom_seals drop constraint if exists custom_seals_culture_check;

create or replace function public.custom_seals_culture() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.culture := coalesce(nullif(trim(new.culture), ''), 'otra');
  if new.culture <> 'otra' and not exists (
    select 1
      from public.events e
      join public.themes t on t.term_id = e.term_id
      join public.theme_cultures c on c.theme_key = t.key
     where e.id = new.event_id and c.key = new.culture
  ) then
    raise exception 'La subtemática de un sello tiene que ser una de la temática de su carrera (o ninguna).';
  end if;
  return new;
end;
$$;
revoke all on function public.custom_seals_culture() from public, anon, authenticated;
drop trigger if exists custom_seals_culture on public.custom_seals;
create trigger custom_seals_culture before insert or update of culture, event_id on public.custom_seals
  for each row execute function public.custom_seals_culture();
