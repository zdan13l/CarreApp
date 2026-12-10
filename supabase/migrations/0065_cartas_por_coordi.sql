-- CarreApp · migración 0065: una carta por cada coordi y las de cada coordi con su grupo de carreras.
--   * Un comité con dos coordis tiene una carta de cada uno (y el comité le escribe a cada uno): passport_words.coordi_id dice de qué coordi es.
--   * Nuevas: to_group (cada coordi a los de su grupo de carreras) y from_group (el grupo de carreras a su coordi).
--   * La carta general de los coordis la firman todos: la base de datos pone sus nombres (author_name) y la app dibuja una firma genérica.
-- Ejecutar completo en Supabase > SQL Editor (después de 0064).

alter table public.passport_words add column coordi_id uuid references public.passports (id) on delete cascade;

alter table public.passport_words drop constraint passport_words_kind_check;
alter table public.passport_words add constraint passport_words_kind_check
  check (kind in ('coordis', 'committee', 'to_lead', 'to_neos', 'from_neos', 'to_group', 'from_group'));
alter table public.passport_words drop constraint passport_words_check;
alter table public.passport_words add constraint passport_words_check check ((kind in ('coordis', 'to_group', 'from_group')) = (committee is null));
alter table public.passport_words add constraint passport_words_coordi_check
  check (case when kind in ('to_group', 'from_group') then coordi_id is not null when kind in ('coordis', 'from_neos') then coordi_id is null else true end);
alter table public.passport_words drop constraint passport_words_author_name_check;
alter table public.passport_words add constraint passport_words_author_name_check check (author_name is null or length(trim(author_name)) between 1 and 600);
alter table public.passport_words drop constraint passport_words_term_id_kind_committee_key;
alter table public.passport_words add constraint passport_words_term_id_kind_committee_key unique nulls not distinct (term_id, kind, committee, coordi_id);

-- Lo ya escrito queda a nombre de su coordi: quien lo firmó o, si no, quien coordina ese comité.
update public.passport_words set coordi_id = author_id where kind in ('committee', 'to_neos') and author_id is not null;
update public.passport_words w set coordi_id = (
    select r.passport_id from public.passport_records r join public.passports p on p.id = r.passport_id
    where r.term_id = w.term_id and not r.disabled and ((r.committee = w.committee and r.committee_lead) or w.committee = any (r.extra_leads))
    order by p.full_name limit 1)
  where w.kind in ('committee', 'to_lead', 'to_neos') and w.coordi_id is null;

-- La firma de la carta general: los nombres de todos los coordis (primero quien coordina la carrera).
create or replace function public.coordi_names(p_term uuid) returns text
language sql stable security definer set search_path = public as $$
  select left(string_agg(p.full_name, ' · ' order by coalesce((r.committee = 'carrera' and r.committee_lead) or 'carrera' = any (r.extra_leads), false) desc, p.full_name), 600)
  from public.passport_records r join public.passports p on p.id = r.passport_id
  where r.term_id = p_term and not r.disabled and ((r.committee is not null and r.committee_lead) or cardinality(r.extra_leads) > 0)
$$;
revoke all on function public.coordi_names(uuid) from public, anon, authenticated;

create or replace function public.passport_words_sign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'coordis' then
    new.author_id := null;
    new.signature := null;
    new.author_name := public.coordi_names(new.term_id);
  end if;
  return new;
end;
$$;
revoke all on function public.passport_words_sign() from public, anon, authenticated;
create trigger passport_words_sign before insert or update on public.passport_words
  for each row execute function public.passport_words_sign();

-- Si cambian los coordis (o su nombre), la firma general cambia con ellos.
create or replace function public.passport_words_resign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'passports' then
    update public.passport_words set author_name = null where kind = 'coordis' and term_id in (select term_id from public.passport_records where passport_id = new.id);
  else
    update public.passport_words set author_name = null where kind = 'coordis' and term_id = case when tg_op = 'DELETE' then old.term_id else new.term_id end;
  end if;
  return null;
end;
$$;
revoke all on function public.passport_words_resign() from public, anon, authenticated;
create trigger passport_records_resign after insert or update or delete on public.passport_records
  for each row execute function public.passport_words_resign();
create trigger passports_resign after update of full_name on public.passports
  for each row execute function public.passport_words_resign();
update public.passport_words set author_name = null where kind = 'coordis';

-- El grupo de carreras de una carrera escrita (la misma regla de career_culture: el mismo nombre, o el que la contiene).
create or replace function public.career_group_of(p_career text) returns uuid
language sql stable security definer set search_path = public as $$
  with want as (select translate(lower(trim(coalesce(p_career, ''))), 'áéíóúüñ', 'aeiouun') as c),
       cand as (select group_id, translate(lower(name), 'áéíóúüñ', 'aeiouun') as n from public.careers)
  select cand.group_id from cand cross join want
   where length(want.c) >= 2 and (cand.n = want.c or position(cand.n in want.c) > 0 or position(want.c in cand.n) > 0)
   order by (cand.n = want.c) desc, length(cand.n) desc
   limit 1
$$;
revoke all on function public.career_group_of(text) from public, anon, authenticated;

-- Los grupos de carreras de una persona en una inducción (con su doble programa); vacío si no está en ella.
create or replace function public.career_groups_of(p_person uuid, p_term uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(g) filter (where g is not null), '{}')
  from public.passport_records r join public.passports p on p.id = r.passport_id
  cross join lateral (values (public.career_group_of(r.career)), (public.career_group_of(p.second_career))) as x (g)
  where r.passport_id = p_person and r.term_id = p_term
$$;
revoke all on function public.career_groups_of(uuid, uuid) from public, anon, authenticated;

-- Quién puede leer cada texto (además del coordinador).
drop policy passport_words_read on public.passport_words;
drop function public.can_read_words(uuid, text, text);
create function public.can_read_words(p_term uuid, p_kind text, p_committee text, p_coordi uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'to_lead' then
      case when p_coordi is not null then p_coordi = auth.uid()
      else exists (
        select 1 from public.passport_records r
        where r.passport_id = auth.uid() and r.term_id = p_term
          and ((r.committee = p_committee and r.committee_lead) or p_committee = any (r.extra_leads)))
      end
    when 'from_neos' then exists (
      select 1 from public.passport_records r
      where r.passport_id = auth.uid() and r.term_id = p_term
        and (r.committee = p_committee or p_committee = any (r.extra_committees)))
    when 'to_neos' then exists (
      select 1 from public.passports p join public.terms t on t.id = p_term
      where p.id = auth.uid() and trim(p.joined_term) = trim(t.name))
    when 'from_group' then p_coordi = auth.uid()
    when 'to_group' then p_coordi = auth.uid() or public.career_groups_of(auth.uid(), p_term) && public.career_groups_of(p_coordi, p_term)
    else true
  end
$$;
create policy passport_words_read on public.passport_words for select to authenticated using (public.can_read_words(term_id, kind, committee, coordi_id));
