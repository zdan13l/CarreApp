-- 0078 — Quién escribe y quién lee cada carta.
--   * La coordi de tu carrera, con nombre: el pasaporte la anuncia antes de que escriba («Carta de Sara»). my_passport_people() (0072, 0074) da
--     además, de clase 'career', quien coordina la carrera de quien inició sesión en cada inducción: alguien de su mismo grupo de carreras que
--     coordina un comité DISTINTO del de los neoinductores ('bienvenida', el Chalecómite): quien solo coordina ese comité le escribe solo a su
--     comité. El pasaporte no puede leer los registros de otras personas, así que sin esto solo sabría su nombre cuando ya escribió.
--     No cambian las columnas ni lo que ya daba.
--   * Los neoinductores le escriben a CADA persona del Chalecómite (from_neos con coordi_id = quien la recibe) y solo esa persona la lee.
--   * La carta a un comité la leen solo las personas de ese comité (antes la base se la daba a cualquier pasaporte; la app ya no la mostraba).
-- Ejecutar completo en Supabase > SQL Editor (después de 0077).
create or replace function public.my_passport_people()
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
  union all
  select 'career'::text, r.id, null::text, p.id, p.full_name, p.nickname, p.photo_path, true, coalesce(p.career, o.career), p.second_career
    from public.passport_records r
    join public.passport_records o
      on o.term_id = r.term_id and o.id <> r.id and not o.disabled
     and public.career_group_of(o.career) = public.career_group_of(r.career)
     and ((o.committee is not null and o.committee <> 'bienvenida' and o.committee_lead) or cardinality(array_remove(o.extra_leads, 'bienvenida')) > 0)
    join public.passports p on p.id = o.passport_id
   where r.passport_id = auth.uid() and not r.disabled and public.passport_active(p.id)
$$;
revoke all on function public.my_passport_people() from public, anon;
grant execute on function public.my_passport_people() to authenticated;

-- La carta de los neoinductores lleva a quién va (no había ninguna escrita).
alter table public.passport_words drop constraint passport_words_coordi_check;
alter table public.passport_words add constraint passport_words_coordi_check
  check (case when kind in ('to_group', 'from_group', 'from_neos') then coordi_id is not null when kind = 'coordis' then coordi_id is null else true end);

-- Quién puede leer cada texto (además del coordinador).
create or replace function public.can_read_words(p_term uuid, p_kind text, p_committee text, p_coordi uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'committee' then p_coordi = auth.uid() or exists (
      select 1 from public.passport_records r
      where r.passport_id = auth.uid() and r.term_id = p_term
        and (r.committee = p_committee or p_committee = any (r.extra_committees)))
    when 'to_lead' then
      case when p_coordi is not null then p_coordi = auth.uid()
      else exists (
        select 1 from public.passport_records r
        where r.passport_id = auth.uid() and r.term_id = p_term
          and ((r.committee = p_committee and r.committee_lead) or p_committee = any (r.extra_leads)))
      end
    when 'from_neos' then p_coordi = auth.uid()
    when 'to_neos' then exists (
      select 1 from public.passports p join public.terms t on t.id = p_term
      where p.id = auth.uid() and trim(p.joined_term) = trim(t.name))
    when 'from_group' then p_coordi = auth.uid()
    when 'to_group' then p_coordi = auth.uid() or public.career_groups_of(auth.uid(), p_term) && public.career_groups_of(p_coordi, p_term)
    else true
  end
$$;

