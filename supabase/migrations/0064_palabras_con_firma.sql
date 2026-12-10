-- CarreApp · migración 0064: las palabras del pasaporte, cada una con la firma de quien la escribió.
-- Cinco textos por inducción:
--   coordis    los coordis a sus inductores            lo ve todo el mundo
--   committee  quien coordina un comité a su comité    lo ve todo el mundo (como hasta ahora)
--   to_lead    el comité a quien lo coordina           solo lo ve quien coordina ese comité
--   to_neos    quien coordina Bienvenida a los neos    solo lo ven los neoinductores (ingresaron en esa inducción)
--   from_neos  los neoinductores a Bienvenida          solo lo ven quienes están en Bienvenida
-- Copia lo que ya estaba escrito (terms.welcome y term_committees), que se quedan como estaban y dejan de usarse.
-- Ejecutar completo en Supabase > SQL Editor.

create table public.passport_words (
  id          uuid primary key default gen_random_uuid(),
  term_id     uuid not null references public.terms (id) on delete cascade,
  kind        text not null check (kind in ('coordis', 'committee', 'to_lead', 'to_neos', 'from_neos')),
  committee   text references public.committees (key) on delete cascade,
  message     text not null check (length(trim(message)) between 1 and 700),
  author_id   uuid references public.passports (id) on delete set null,
  -- a copy of the name: a passport cannot read other people's rows, and the signature stays if the person leaves
  author_name text check (author_name is null or length(trim(author_name)) between 1 and 80),
  -- a stroke drawn on the screen (an SVG path) or a picture of the signature
  signature   text check (signature is null or (length(signature) <= 150000 and (signature ~ '^M[ML0-9 .]*$' or signature ~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$'))),
  check ((kind = 'coordis') = (committee is null)),
  check (kind not in ('to_neos', 'from_neos') or committee = 'bienvenida'),
  unique nulls not distinct (term_id, kind, committee)
);

-- Quién puede leer cada texto (además del coordinador).
create or replace function public.can_read_words(p_term uuid, p_kind text, p_committee text) returns boolean
language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'to_lead' then exists (
      select 1 from public.passport_records r
      where r.passport_id = auth.uid() and r.term_id = p_term
        and ((r.committee = p_committee and r.committee_lead) or p_committee = any (r.extra_leads)))
    when 'from_neos' then exists (
      select 1 from public.passport_records r
      where r.passport_id = auth.uid() and r.term_id = p_term
        and (r.committee = p_committee or p_committee = any (r.extra_committees)))
    when 'to_neos' then exists (
      select 1 from public.passports p join public.terms t on t.id = p_term
      where p.id = auth.uid() and trim(p.joined_term) = trim(t.name))
    else true
  end
$$;

alter table public.passport_words enable row level security;
create policy passport_words_read on public.passport_words for select to authenticated using (public.can_read_words(term_id, kind, committee));
create policy passport_words_admin on public.passport_words for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.passport_words (term_id, kind, committee, message)
  select id, 'coordis', null, welcome from public.terms where welcome is not null and length(trim(welcome)) between 1 and 700;
insert into public.passport_words (term_id, kind, committee, message)
  select term_id, 'committee', committee, message from public.term_committees where committee in (select key from public.committees);
