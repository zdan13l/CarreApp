-- CarreApp · migración 0058: la Carrera de prueba tiene lo suyo y no toca nada real.
--  * La carrera de prueba era la vieja «Carrera 2710» renombrada (0036): seguía en el semestre 2710 y por eso usaba la temática real (Mitologías),
--    sus subtemáticas, sus sellos y veía a los inductores de ese semestre. Ahora tiene su propio semestre, «PRUEBA», con una temática inventada
--    que se nota que es de prueba: «Frutería (prueba)», con cuatro subtemáticas (Tropicales, Cítricas, Frutos rojos y Silvestres).
--  * Sus sellos (temática, subtemáticas y bases) llevan dibujos propios de /public/prueba/sellos, y las fotos de sus grupos y bases que eran las del
--    campus pasan a las de /public/prueba (con la etiqueta PRUEBA). Nada de eso lo usa una carrera real.
--  * Los registros de pasaporte del semestre 2710 que apuntaban a un grupo o una base de la carrera de prueba se sueltan (la persona sigue en 2710).
--  * La carrera de prueba no lleva inductores reales (se prueba con sus usuarios prueba.*): enroll_active_inductors() la rechaza y ningún registro de
--    pasaporte puede quedar en su semestre (passport_records_not_test), así ningún pasaporte real gana una inducción de mentira.
-- Ejecutar completo en Supabase > SQL Editor.

do $$
declare
  t uuid; term uuid; th constant text := 'carrera-de-prueba'; i int := 0; r record; k text;
  shapes text[] := array['tablet', 'roundsq', 'pentagon', 'oval', 'arch', 'wide', 'scallop', 'hexagon', 'octagon', 'shield', 'circle'];
  colors text[] := array['#0077b6', '#e76f51', '#5a189a', '#2d6a4f', '#c9184a', '#f77f00', '#118ab2', '#6a994e'];
  fruits text[] := array['mangos', 'fresas', 'limones', 'uvas', 'pinas', 'papayas', 'cerezas'];
  places text[] := array['faro', 'mercado', 'estacion', 'mirador'];
begin
  select id into t from public.events where is_test limit 1;
  if t is null then return; end if;

  -- its own semester and its own made-up theme
  insert into public.terms (name, theme) values ('PRUEBA', th) on conflict (name) do nothing;
  select id into term from public.terms where name = 'PRUEBA';
  update public.terms set theme = th where id = term;
  if not exists (select 1 from public.themes where key = th) then
    insert into public.themes (key, name, is_global, term_id, template_of) values (th, 'Frutería (prueba)', false, term, th);
  end if;
  insert into public.theme_cultures (theme_key, key, name, myth, ink, ornament, emblem, sort_order) values
    (th, 'tropicales', 'Tropicales', 'Subtemática de prueba: frutas de tierra caliente (mango, piña, papaya).', 1, 'plain', 'Piña', 1),
    (th, 'citricas', 'Cítricas', 'Subtemática de prueba: frutas ácidas (limón, naranja, mandarina).', 2, 'plain', 'Limón', 2),
    (th, 'rojas', 'Frutos rojos', 'Subtemática de prueba: fresas, cerezas y frambuesas.', 3, 'plain', 'Fresa', 3),
    (th, 'silvestres', 'Silvestres', 'Subtemática de prueba: moras y uvas del monte.', 4, 'plain', 'Mora', 4)
  on conflict (theme_key, key) do nothing;
  insert into public.group_cultures (theme_key, group_id, culture_key)
    select th, g.id, (array['tropicales', 'citricas', 'rojas', 'silvestres'])[1 + ((g.n - 1) % 4)]
      from (select id, row_number() over (order by sort_order, name) as n from public.career_groups) g
  on conflict (theme_key, group_id) do nothing;

  -- it leaves the semester of the real carrera: what pointed at its groups or bases from 2710 is let go, and its old theme seals go away
  update public.passport_records set team_id = null where team_id in (select id from public.teams where event_id = t) and term_id <> term;
  update public.passport_records set base_id = null where base_id in (select id from public.bases where event_id = t) and term_id <> term;
  delete from public.event_seals where event_id = t and kind in ('theme', 'subtheme', 'base');
  update public.events set term_id = term where id = t;

  -- its own seals, with its own drawings
  insert into public.event_seals (event_id, kind, ref, shape, color, image_path) values
    (t, 'theme', th, 'scallop', '#2a9d8f', '/prueba/sellos/fruteria.svg'),
    (t, 'subtheme', 'tropicales', 'hexagon', '#f4a261', '/prueba/sellos/tropicales.svg'),
    (t, 'subtheme', 'citricas', 'circle', '#c9a227', '/prueba/sellos/citricas.svg'),
    (t, 'subtheme', 'rojas', 'shield', '#d62828', '/prueba/sellos/rojas.svg'),
    (t, 'subtheme', 'silvestres', 'octagon', '#6a4c93', '/prueba/sellos/silvestres.svg');
  for r in select id, name, location_photo_path from public.bases where event_id = t order by sort_order, name loop
    i := i + 1;
    k := translate(lower(trim(r.name)), 'áéíóúñ', 'aeioun');
    if not (k = any (places)) then k := places[1 + ((i - 1) % 4)]; end if;
    insert into public.event_seals (event_id, kind, ref, shape, color, image_path)
      values (t, 'base', r.id::text, shapes[1 + ((i - 1) % 11)], colors[1 + ((i - 1) % 8)], '/prueba/sellos/' || k || '.svg');
    if r.location_photo_path is null or r.location_photo_path like '/campus%' then
      update public.bases set location_photo_path = '/prueba/bases/' || k || '.svg' where id = r.id;
    end if;
  end loop;
  i := 0;
  for r in select id, name, photo_path from public.teams where event_id = t order by sort_order, name loop
    i := i + 1;
    k := translate(lower(trim(r.name)), 'áéíóúñ', 'aeioun');
    if not (k = any (fruits)) then k := fruits[1 + ((i - 1) % 7)]; end if;
    if r.photo_path is null or r.photo_path like '/campus%' then
      update public.teams set photo_path = '/prueba/grupos/' || k || '.svg' where id = r.id;
    end if;
  end loop;
end $$;

-- ============================================================ no real inductors in the test carrera
create or replace function public.enroll_active_inductors(p_event uuid) returns int
language plpgsql security definer set search_path = public as $$
declare t uuid; th text; n int; test boolean;
begin
  if not public.is_admin() then raise exception 'Solo el coordi puede agregar inductores a una carrera.'; end if;
  select term_id, is_test into t, test from public.events where id = p_event;
  if test then raise exception 'La carrera de prueba no lleva inductores reales: se prueba con sus usuarios prueba.*, y así ningún pasaporte cambia.'; end if;
  if t is null then raise exception 'Esa carrera no tiene semestre.'; end if;
  select theme into th from public.terms where id = t;
  insert into public.passport_records (passport_id, term_id, role, career, culture)
    select p.id, t, 'runner', p.career, c.culture
      from public.passports p
      cross join lateral (select public.career_culture(th, p.career) as culture) c
     where p.status = 'active' and p.career is not null and c.culture is not null
       and not exists (select 1 from public.passport_records r where r.passport_id = p.id and r.term_id = t)
  on conflict (passport_id, term_id) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.enroll_active_inductors(uuid) from public, anon;
grant execute on function public.enroll_active_inductors(uuid) to authenticated;

create or replace function public.passport_records_not_in_test() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.events e where e.is_test and e.term_id = new.term_id) then
    raise exception 'La carrera de prueba no lleva inductores reales: ningún pasaporte puede tener una inducción en ella.';
  end if;
  return new;
end;
$$;
revoke all on function public.passport_records_not_in_test() from public, anon, authenticated;
drop trigger if exists passport_records_not_test on public.passport_records;
create trigger passport_records_not_test before insert or update of term_id on public.passport_records
  for each row execute function public.passport_records_not_in_test();
