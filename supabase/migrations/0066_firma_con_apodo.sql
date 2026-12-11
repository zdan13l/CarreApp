-- CarreApp · migración 0066: las cartas se firman con el apodo y cada persona es de un solo grupo de carreras.
--   * La firma ya no es una imagen que se sube: la app escribe en cursiva el apodo de quien firma. author_name guarda ese apodo (el nombre solo
--     si la persona no tiene) y la base de datos lo mantiene al día.
--   * Las cartas de cada grupo de carreras salen de la carrera de la persona; el doble programa ya no la mete en un segundo grupo.
--   * La columna signature se queda como está y la app deja de usarla.
-- Ejecutar completo en Supabase > SQL Editor (después de 0065).

-- Cómo se firma una persona: su apodo.
create or replace function public.passport_nick(p_person uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(trim(nickname), ''), full_name) from public.passports where id = p_person
$$;
revoke all on function public.passport_nick(uuid) from public, anon, authenticated;

create or replace function public.coordi_names(p_term uuid) returns text
language sql stable security definer set search_path = public as $$
  select left(string_agg(public.passport_nick(p.id), ' · ' order by coalesce((r.committee = 'carrera' and r.committee_lead) or 'carrera' = any (r.extra_leads), false) desc, public.passport_nick(p.id)), 600)
  from public.passport_records r join public.passports p on p.id = r.passport_id
  where r.term_id = p_term and not r.disabled and ((r.committee is not null and r.committee_lead) or cardinality(r.extra_leads) > 0)
$$;

create or replace function public.passport_words_sign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'coordis' then
    new.author_id := null;
    new.signature := null;
    new.author_name := public.coordi_names(new.term_id);
  elsif new.author_id is not null then
    new.author_name := coalesce(public.passport_nick(new.author_id), new.author_name);
  end if;
  return new;
end;
$$;

-- Si cambia el apodo (o el nombre) de alguien, cambian las firmas.
create or replace function public.passport_words_resign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'passports' then
    update public.passport_words set author_name = null
     where author_id = new.id or (kind = 'coordis' and term_id in (select term_id from public.passport_records where passport_id = new.id));
  else
    update public.passport_words set author_name = null where kind = 'coordis' and term_id = case when tg_op = 'DELETE' then old.term_id else new.term_id end;
  end if;
  return null;
end;
$$;
drop trigger passports_resign on public.passports;
create trigger passports_resign after update of full_name, nickname on public.passports
  for each row execute function public.passport_words_resign();

-- Un solo grupo de carreras por persona: el de su carrera.
create or replace function public.career_groups_of(p_person uuid, p_term uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(public.career_group_of(r.career)) filter (where public.career_group_of(r.career) is not null), '{}')
  from public.passport_records r
  where r.passport_id = p_person and r.term_id = p_term
$$;

-- Lo ya escrito toma el apodo.
update public.passport_words set author_name = null where kind = 'coordis' or author_id is not null;
