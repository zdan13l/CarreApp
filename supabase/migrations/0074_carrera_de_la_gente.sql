-- 0074 — La carrera de la gente del pasaporte: al tocar a alguien se ve su foto en grande y qué estudia.
-- my_passport_people() (0072) daba de cada persona nombre, apodo y foto. Ahora da además su carrera (y la otra, si hace doble programa): la de su
-- ficha (passports.career, 0043) y, si no la tiene, la que quedó en su registro de esa inducción. Sigue dando SOLO a la gente con la que quien
-- inició sesión comparte grupo, base, comité o generación, y nada más de su fila (ni usuario, ni canción, ni número, ni cumpleaños).
-- Cambian las columnas que devuelve, así que la función se borra y se crea de nuevo.
drop function if exists public.my_passport_people();
create function public.my_passport_people()
returns table (kind text, record_id uuid, committee text, person_id uuid, full_name text, nickname text, photo_path text, is_lead boolean, career text, second_career text)
language sql stable security definer set search_path = public as $$
  select 'partner'::text, r.id, null::text, p.id, p.full_name, p.nickname, p.photo_path, false, coalesce(p.career, o.career), p.second_career
    from public.passport_records r
    join public.passport_records o
      on o.id <> r.id and not o.disabled
     and ((r.team_id is not null and o.team_id = r.team_id) or (r.base_id is not null and o.base_id = r.base_id))
    join public.passports p on p.id = o.passport_id
   where r.passport_id = auth.uid() and not r.disabled and public.passport_active(p.id)
  union all
  select 'committee'::text, r.id, c.key, p.id, p.full_name, p.nickname, p.photo_path,
         ((o.committee = c.key and o.committee_lead) or c.key = any (o.extra_leads)), coalesce(p.career, o.career), p.second_career
    from public.passport_records r
    cross join lateral unnest(array_remove(array[r.committee] || r.extra_committees, null)) as c(key)
    join public.passport_records o
      on o.term_id = r.term_id and o.id <> r.id and not o.disabled
     and (o.committee = c.key or c.key = any (o.extra_committees))
    join public.passports p on p.id = o.passport_id
   where r.passport_id = auth.uid() and not r.disabled and public.passport_active(p.id)
  union all
  select 'generation'::text, null::uuid, null::text, p.id, p.full_name, p.nickname, p.photo_path, false, p.career, p.second_career
    from public.passports me
    join public.passports p on p.id <> me.id and public.generation_keys(p.generation) && public.generation_keys(me.generation)
   where me.id = auth.uid() and cardinality(public.generation_keys(me.generation)) > 0 and public.passport_active(p.id)
$$;
revoke all on function public.my_passport_people() from public, anon;
grant execute on function public.my_passport_people() to authenticated;
