-- CarreApp · migración 0082: lo que los neoinductores le escriben al Chalecómite lo firma toda su generación.
--   * from_neos no tiene autor: author_name es la generación que entró en el semestre de la inducción (generations.term), por ejemplo «Minichips».
--     Si dos entraron en él, las dos. Si ninguna, queda vacío y la app escribe «Los neoinductores».
--   * La firma se pone al día si se crea, renombra o cambia de semestre una generación. Lo ya escrito pasa a firmarlo la generación.
--   * Los permisos no cambian: cada carta la sigue leyendo solo quien la recibe.
-- Ejecutar completo en Supabase > SQL Editor (después de 0081).

create or replace function public.neo_generation_name(p_term uuid) returns text
language sql stable security definer set search_path = public as $$
  select left(string_agg(g.name, ' · ' order by g.sort_order, g.name), 600)
  from public.generations g join public.terms t on t.id = p_term
  where g.term = trim(t.name)
$$;
revoke all on function public.neo_generation_name(uuid) from public, anon, authenticated;

create or replace function public.passport_words_sign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'coordis' then
    new.author_id := null;
    new.signature := null;
    new.author_name := public.coordi_names(new.term_id);
  elsif new.kind = 'from_neos' then
    new.author_id := null;
    new.signature := null;
    new.author_name := public.neo_generation_name(new.term_id);
  elsif new.author_id is not null then
    new.author_name := coalesce(public.passport_nick(new.author_id), new.author_name);
  end if;
  return new;
end;
$$;

create or replace function public.passport_words_resign_neos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.passport_words set author_name = null where kind = 'from_neos';
  return null;
end;
$$;
revoke all on function public.passport_words_resign_neos() from public, anon, authenticated;
drop trigger if exists generations_resign_neos on public.generations;
create trigger generations_resign_neos after insert or update or delete on public.generations
  for each statement execute function public.passport_words_resign_neos();

-- Lo ya escrito toma la firma de la generación.
update public.passport_words set author_name = null where kind = 'from_neos';
