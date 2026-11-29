-- CarreApp · migración 0053: el logo de un comité hecho con una imagen subida en el taller de sellos.
--  * committees.logo_path: la ruta (en el bucket `photos`, carpeta committees/) de la imagen del comité, ya convertida en tinta (blanca sobre
--    transparente). El círculo, los aros, las estrellas y el nombre son siempre los mismos; de la imagen se dibujan el logo dorado sobre negro
--    (quien coordina) y el de color del comité sobre negro y sobre blanco. Es opcional: los seis comités que traen su logo en public/comites lo
--    conservan mientras no se suba una imagen, y uno nuevo muestra un aro con su inicial.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.committees
  add column if not exists logo_path text check (logo_path is null or (length(logo_path) <= 200 and logo_path like 'committees/%'));
