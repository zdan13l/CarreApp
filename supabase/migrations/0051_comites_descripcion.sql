-- CarreApp · migración 0051: la presentación GENERAL de cada comité (la misma en todas las inducciones).
--  * committees.description: qué es el comité, en pocas líneas, para darlo a conocer en el pasaporte.
--  * committees.general_phrase: su frase general. La que ya existía (tagline) es la de la temática Mitologías y sigue saliendo en los sellos de
--    esa temática; la general es la que acompaña al símbolo general del comité.
--  * Se cargan las descripciones de los seis comités y las frases generales de los que ya la tienen (la de Bienvenida está pendiente).
--    Solo se escribe donde está vacío, para no pisar lo que el coordi ya haya cambiado.
-- Ejecutar completo en Supabase > SQL Editor.

alter table public.committees
  add column if not exists description text check (description is null or length(description) <= 600),
  add column if not exists general_phrase text check (general_phrase is null or length(general_phrase) <= 80);

update public.committees c set
  description = v.description,
  general_phrase = coalesce(c.general_phrase, v.phrase)
from (values
  ('meraki', 'El comité de inducts para inducts. Nos recuerda que somos personas frágiles y que, antes de acompañar a los neos, tenemos que entender lo que sentimos nosotros. Su mariposa, el alma, es ese cuidado: primero nos cuidamos entre inducts para después darles eso mismo a quienes llegan.', 'Con el alma, la pasión y el corazón'),
  ('carrera', 'El comité que le enseña a los neos la universidad a través de una competencia sana: bases, retos y puntos que los hacen recorrer el campus, conocer sus espacios y a su gente. Todo lo que ocurre en CarreApp es obra de este comité.', 'Conocer la universidad compitiendo'),
  ('conzumo', 'El comité que les muestra a los neos los excesos de la vida universitaria: la fiesta, el baile, las apuestas, las sustancias. Les enseña que, al entrar a la universidad, todo eso queda a su disposición, y los invita a reflexionar: no está mal en sí, pero en exceso hace daño, y caer o no depende de ellos.', 'La decisión siempre es tuya'),
  ('clausura', 'El comité que cierra la semana de inducción: una obra de teatro para los neos, unos premios para ellos y, sobre todo, el momento en que honramos a los inducts que terminan su etapa. Cada uno deja su saco de inducción en un perchero, un cierre muy emotivo.', 'Cerrar una etapa con el corazón'),
  ('caos', 'El comité de las muchas cosas, con dos misiones: que los neos vean que no van a trabajar solos, sin importar su carrera, porque el trabajo en equipo es fundamental en la facultad; y que sientan las preocupaciones de esta nueva etapa y descubran la red de apoyo que tienen a su alrededor.', 'Nadie camina solo'),
  ('bienvenida', 'El comité que induce a los neoinductores, los nuevos inductores. Los acompaña en su proceso para que se adapten más rápido y tengan nuevas herramientas a la hora de desempeñar su papel.', null)
) as v(key, description, phrase)
where c.key = v.key and c.description is null;
