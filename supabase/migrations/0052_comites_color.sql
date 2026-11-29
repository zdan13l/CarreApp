-- CarreApp · migración 0052: el color de un comité, a libre elección.
--  * committees.color: un color en hexadecimal (#rrggbb) que el coordi elige con el selector de color al agregar un comité (ya no son las cinco
--    tintas fijas). Es opcional: los seis comités que traen su logo toman su color del propio logo y los que ya existían siguen con su tinta
--    (committees.ink), que se queda como respaldo.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.committees
  add column if not exists color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$');
