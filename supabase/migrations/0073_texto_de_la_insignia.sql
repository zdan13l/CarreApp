-- CarreApp · migración 0073: el texto que dice cada insignia en el pasaporte.
--  * Cada insignia (la de cada grupo de carreras y la general) puede llevar un texto propio, que el coordinador escribe en Insignias y que el
--    pasaporte enseña bajo la medalla. Vacío (null) = el texto que la app trae por defecto.
--  * La Cruz San Pedro Claver ya no se explica en cada insignia: tiene su propia hoja en el pasaporte, una sola vez.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.badges add column if not exists passport_text text;

alter table public.badges drop constraint if exists badges_passport_text_len;
alter table public.badges add constraint badges_passport_text_len check (passport_text is null or char_length(passport_text) <= 1500);

-- nada más hace falta: `badges_read` (todos los que iniciaron sesión leen) y `badges_admin` (solo el coordinador escribe) de la 0036 ya cubren la columna
