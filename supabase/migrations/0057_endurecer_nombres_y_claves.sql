-- CarreApp · migración 0057: tres cierres que dejó la revisión de las pantallas globales.
--  * Una generación no puede llevar «/», «,» ni «+» en su nombre: las personas guardan sus generaciones unidas por « / » (y se leen partiendo por esos
--    signos), así que un nombre con ellos partiría la generación de todos los que la tienen. Lo exige el catálogo y rename_generation() lo dice con claridad.
--  * La insignia GENERAL no se puede mover: su clave no cambia y no se le pone grupo (antes solo estaba protegida contra el borrado, y cambiándole la clave
--    se podía borrar).
--  * La ruta de la imagen de un comité no puede llevar «..» (solo se arma una dirección de Storage con ella, pero no hay razón para aceptarla).
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.generations drop constraint if exists generations_name_no_separator;
alter table public.generations add constraint generations_name_no_separator check (name !~ '[/,+]');

create or replace function public.rename_generation(p_key text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare
  old_name text;
  new_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  new_key text := public.generation_plain(new_name);
begin
  if not public.is_admin() then raise exception 'Solo el coordi puede cambiar una generación.'; end if;
  select name into old_name from public.generations where key = p_key;
  if old_name is null then raise exception 'Esa generación no existe.'; end if;
  if new_name ~ '[/,+]' then raise exception 'El nombre de una generación no puede llevar «/», «,» ni «+».'; end if;
  if length(new_name) not between 1 and 30 or length(new_key) not between 3 and 20 then raise exception 'El nombre necesita entre 3 y 20 letras.'; end if;
  if new_name = old_name then return; end if;
  if new_key <> p_key and exists (select 1 from public.generations where key = new_key) then raise exception 'Ya existe una generación con ese nombre.'; end if;

  perform set_config('carreapp.renaming_generation', 'on', true); -- only for this transaction: lets the guard of 0039 through
  update public.generations set key = new_key, name = new_name where key = p_key;
  perform set_config('carreapp.renaming_generation', 'off', true);

  -- everybody who belongs to it keeps it under the new name (the other generations of a person, «Barbies / Peluches», stay as they are)
  update public.passports p set generation = (
    select string_agg(case when public.generation_plain(part) = p_key then new_name else trim(part) end, ' / ' order by ord)
      from unnest(regexp_split_to_array(p.generation, '[/,+]')) with ordinality as t(part, ord)
     where public.generation_plain(part) <> ''
  )
  where p_key = any (public.generation_keys(p.generation));
end;
$$;
revoke all on function public.rename_generation(text, text) from public, anon;
grant execute on function public.rename_generation(text, text) to authenticated;

-- the general insignia: never deleted (0055) and never moved
create or replace function public.badges_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if old.key = 'general' and (new.key is distinct from 'general' or new.group_id is not null) then
      raise exception 'La insignia general no se mueve: conserva su clave y no pertenece a ningún grupo.';
    end if;
    return new;
  end if;
  if old.key = 'general' then raise exception 'La insignia general no se borra.'; end if;
  return old;
end;
$$;
revoke all on function public.badges_guard() from public, anon, authenticated;
drop trigger if exists badges_guard on public.badges;
create trigger badges_guard before update or delete on public.badges for each row execute function public.badges_guard();

alter table public.committees drop constraint if exists committees_logo_path_clean;
alter table public.committees add constraint committees_logo_path_clean check (logo_path is null or logo_path !~ '\.\.');
