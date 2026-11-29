-- CarreApp · migración 0056: el color de un grupo de carreras, a libre elección.
--  * career_groups.color: un color en hexadecimal (#rrggbb) que el coordi elige con el selector de color al crear o editar un grupo en Carreras y
--    temáticas, como el de los comités (0052). Es opcional: un grupo sin color conserva el que tenía (el de siempre de los cinco primeros y,
--    para los que vengan, el siguiente de la lista).
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.career_groups
  add column if not exists color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$');
