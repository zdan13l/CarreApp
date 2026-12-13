-- 0072 — La gente del pasaporte: quién está contigo en el grupo, en el comité y en la generación.
-- El pasaporte enseña con foto a la pareja (o al trío) del grupo y a los inductores de la misma base, al coordi de cada comité con sus compañeros,
-- y a quienes son de la misma generación. my_passport_context() solo devolvía los nombres del grupo o de la base (0025, 0071), sin foto ni apodo y
-- sin nada de los comités ni de la generación.
-- Esta función devuelve, SOLO para la persona que ha iniciado sesión y SOLO de sus propios registros, a esa gente con lo que el pasaporte imprime de
-- cada una: nombre, apodo y foto. Nada más de su fila (ni usuario, ni carrera, ni canción, ni número). No abre ninguna tabla: las lecturas siguen
-- cerradas por RLS, y quien no tiene pasaporte (el coordinador de la app, por ejemplo) no recibe nada.
--   partner     quien comparte MI grupo o MI base en cada una de mis inducciones (record_id = mi registro)
--   committee   quien está en cada uno de MIS comités de esa inducción (record_id = mi registro, committee = la clave); is_lead = lo coordina
--   generation  quien es de mi misma generación (una generación doble comparte con cualquiera de sus dos)
create or replace function public.my_passport_people()
returns table (kind text, record_id uuid, committee text, person_id uuid, full_name text, nickname text, photo_path text, is_lead boolean)
language sql stable security definer set search_path = public as $$
  select 'partner'::text, r.id, null::text, p.id, p.full_name, p.nickname, p.photo_path, false
    from public.passport_records r
    join public.passport_records o
      on o.id <> r.id and not o.disabled
     and ((r.team_id is not null and o.team_id = r.team_id) or (r.base_id is not null and o.base_id = r.base_id))
    join public.passports p on p.id = o.passport_id
   where r.passport_id = auth.uid() and not r.disabled and public.passport_active(p.id)
  union all
  select 'committee'::text, r.id, c.key, p.id, p.full_name, p.nickname, p.photo_path,
         ((o.committee = c.key and o.committee_lead) or c.key = any (o.extra_leads))
    from public.passport_records r
    cross join lateral unnest(array_remove(array[r.committee] || r.extra_committees, null)) as c(key)
    join public.passport_records o
      on o.term_id = r.term_id and o.id <> r.id and not o.disabled
     and (o.committee = c.key or c.key = any (o.extra_committees))
    join public.passports p on p.id = o.passport_id
   where r.passport_id = auth.uid() and not r.disabled and public.passport_active(p.id)
  union all
  select 'generation'::text, null::uuid, null::text, p.id, p.full_name, p.nickname, p.photo_path, false
    from public.passports me
    join public.passports p on p.id <> me.id and public.generation_keys(p.generation) && public.generation_keys(me.generation)
   where me.id = auth.uid() and cardinality(public.generation_keys(me.generation)) > 0 and public.passport_active(p.id)
$$;
revoke all on function public.my_passport_people() from public, anon;
grant execute on function public.my_passport_people() to authenticated;
