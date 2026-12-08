-- CarreApp · migración 0059: la temática de la Carrera de prueba tiene una subtemática por grupo de carreras.
--  * Una temática tiene tantas subtemáticas como grupos de carreras (hoy 5: Tronicas, Sistemas, Industrial, Biomec y Civil), y cada grupo lleva la
--    suya. La 0058 le dio cuatro a «Frutería (prueba)» y repetía una: ahora suma la quinta, «Andinas» (uchuva, lulo, curuba), con su sello propio
--    (/prueba/sellos/andinas.svg), y reparte una subtemática distinta a cada grupo, en el orden de los grupos.
--  * Solo toca la temática de prueba (carrera-de-prueba): ninguna temática real cambia.
-- Ejecutar completo en Supabase > SQL Editor.

do $$
declare
  th constant text := 'carrera-de-prueba';
  subs text[] := array['tropicales', 'citricas', 'rojas', 'silvestres', 'andinas'];
  t uuid;
begin
  if not exists (select 1 from public.themes where key = th) then return; end if;

  insert into public.theme_cultures (theme_key, key, name, myth, ink, ornament, emblem, sort_order) values
    (th, 'andinas', 'Andinas', 'Subtemática de prueba: frutas de la montaña (uchuva, lulo, curuba).', 5, 'plain', 'Uchuva', 5)
  on conflict (theme_key, key) do nothing;

  -- one subtheme per career group, in the order of the groups (a sixth group would start over)
  insert into public.group_cultures (theme_key, group_id, culture_key)
    select th, g.id, subs[1 + ((g.n - 1) % 5)]
      from (select id, row_number() over (order by sort_order, name) as n from public.career_groups) g
  on conflict (theme_key, group_id) do update set culture_key = excluded.culture_key;

  -- its seal, in the test carrera that holds the theme
  select e.id into t from public.events e join public.themes x on x.term_id = e.term_id where e.is_test and x.key = th limit 1;
  if t is not null and not exists (select 1 from public.event_seals where event_id = t and kind = 'subtheme' and ref = 'andinas') then
    insert into public.event_seals (event_id, kind, ref, shape, color, image_path) values (t, 'subtheme', 'andinas', 'arch', '#2d6a4f', '/prueba/sellos/andinas.svg');
  end if;
end $$;
