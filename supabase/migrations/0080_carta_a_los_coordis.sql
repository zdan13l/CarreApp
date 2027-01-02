-- CarreApp · migración 0080: la carta de los inductores a los coordis.
--   * Nueva: from_inductors (una por inducción: la escribe una persona en nombre de los inductores de ese semestre). No es de un comité ni de un
--     coordi en particular.
--   * La leen solo los coordis de esa inducción: quien coordina un comité (cualquiera). Nadie más, tampoco quien la firma.
--   * La firma es el apodo de quien la escribe, como en las demás cartas (passport_words_sign, 0066). Lo demás queda igual.
-- Ejecutar completo en Supabase > SQL Editor (después de 0079).

alter table public.passport_words drop constraint passport_words_kind_check;
alter table public.passport_words add constraint passport_words_kind_check
  check (kind in ('coordis', 'committee', 'to_lead', 'to_neos', 'from_neos', 'to_group', 'from_group', 'from_inductors'));
alter table public.passport_words drop constraint passport_words_check;
alter table public.passport_words add constraint passport_words_check check ((kind in ('coordis', 'to_group', 'from_group', 'from_inductors')) = (committee is null));
alter table public.passport_words drop constraint passport_words_coordi_check;
alter table public.passport_words add constraint passport_words_coordi_check
  check (case when kind in ('to_group', 'from_group', 'from_neos') then coordi_id is not null when kind in ('coordis', 'from_inductors') then coordi_id is null else true end);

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
    when 'from_inductors' then exists (
      select 1 from public.passport_records r
      where r.passport_id = auth.uid() and r.term_id = p_term and not r.disabled
        and ((r.committee is not null and r.committee_lead) or cardinality(r.extra_leads) > 0))
    else true
  end
$$;
