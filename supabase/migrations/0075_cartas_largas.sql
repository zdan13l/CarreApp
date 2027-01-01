-- CarreApp · migración 0075: las cartas del pasaporte pueden ser largas (de 700 a 3000 caracteres), porque la gente escribe mucho.
-- Solo cambia el tope de passport_words.message: nada de lo escrito se toca y los permisos quedan igual.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.passport_words drop constraint if exists passport_words_message_check;
alter table public.passport_words add constraint passport_words_message_check check (length(trim(message)) between 1 and 3000);
