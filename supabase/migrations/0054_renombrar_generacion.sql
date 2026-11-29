-- CarreApp · migración 0054: cambiar el nombre de una generación sin perder a nadie.
--  * rename_generation(generación, nombre nuevo) (solo el coordi): cambia el nombre (y la clave que sale de él) en el catálogo y, en el mismo paso,
--    el nombre guardado por cada persona que pertenece a ella (passports.generation, que guarda los nombres: «Barbies / Peluches»). Así nadie
--    queda con una generación que ya no existe. Su sello, su semestre y su orden no se tocan.
--  * El guard de 0039 sigue impidiendo cambiar el nombre con un UPDATE suelto: solo esta función lo permite.
-- Ejecutar completo en Supabase > SQL Editor.

create or replace function public.generations_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.key is distinct from old.key or new.name is distinct from old.name)
     and coalesce(current_setting('carreapp.renaming_generation', true), '') <> 'on' then
    raise exception 'El nombre de una generación se cambia desde Generaciones (las personas la guardan por su nombre).';
  end if;
  if tg_op = 'DELETE' then
    if exists (select 1 from public.passports where old.key = any (public.generation_keys(generation))) then
      raise exception 'No puedes borrar la generación %: hay personas que pertenecen a ella.', old.name;
    end if;
    return old;
  end if;
  return new;
end;
$$;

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
