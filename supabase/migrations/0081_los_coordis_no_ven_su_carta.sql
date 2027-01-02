-- CarreApp · migración 0081: los coordis no leen la carta que ellos les escriben a los inductores.
--   * La carta general (coordis) la lee todo el mundo menos quien coordina un comité en esa inducción. En las inducciones en las que no fue
--     coordi, la sigue leyendo. A los coordis les llega la que les escriben los inductores (from_inductors, 0080).
--   * Solo cambia can_read_words; lo escrito no se toca.
-- Ejecutar completo en Supabase > SQL Editor (después de 0080).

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
    when 'coordis' then not exists (
      select 1 from public.passport_records r
      where r.passport_id = auth.uid() and r.term_id = p_term and not r.disabled
        and ((r.committee is not null and r.committee_lead) or cardinality(r.extra_leads) > 0))
    else true
  end
$$;
