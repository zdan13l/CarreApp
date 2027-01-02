# Registro SQL

Historial de **todos los scripts SQL aplicados** en el proyecto de Supabase. Cada cambio de base de datos se agrega aquí **en orden**, con fecha, motivo y cómo revertirlo.

**Regla de oro:** nunca se edita un script ya aplicado. Si hay que cambiar algo, se crea un script nuevo (`0002_…`, `0003_…`) en `supabase/migrations/` y se agrega una fila a esta tabla.

## Cómo aplicar un script
1. Supabase > **SQL Editor** > New query.
2. Pegar el contenido del archivo completo y pulsar **Run**.
3. Verificar que diga *Success* y registrar aquí la fecha.

## Historial

| # | Archivo | Aplicado | Resumen |
|---|---|---|---|
| 0001 | [`0001_initial_schema.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0001_initial_schema.sql) | 2026-11-15 | Esquema inicial: tipos, 10 tablas, vista de ranking, funciones, triggers, RLS y tiempo real |
| 0002 | [`0002_storage_and_event_validation.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0002_storage_and_event_validation.sql) | 2026-11-15 | Bucket de fotos, políticas de Storage y validación para activar la Carrera |
| 0003 | [`0003_staff_rules.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0003_staff_rules.sql) | 2026-11-15 | Un inductor por base y un corredor por grupo; mínimo 2 corredores por grupo para activar |
| 0004 | [`0004_no_ties.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0004_no_ties.sql) | 2026-11-15 | El puntaje siempre exige un ganador (sin empates por ítem) |
| 0005 | [`0005_scoring_order.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0005_scoring_order.sql) | 2026-11-15 | Una base califica sus rondas en orden |
| 0006 | [`0006_void_items.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0006_void_items.sql) | 2026-11-15 | Ítems invalidados por el coordinador |
| 0007 | [`0007_arrival_and_base_photo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0007_arrival_and_base_photo.sql) | 2026-11-15 | Llegada de los grupos y foto de la base editable por sus inductores |
| 0008 | [`0008_private_base_info.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0008_private_base_info.sql) | _pendiente_ | Información y preguntas de la base privadas; bases en tiempo real |
| 0009 | [`0009_map_and_gps.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0009_map_and_gps.sql) | 2026-11-15 | Ubicación de las bases y última ubicación de cada grupo (GPS) |
| 0010 | [`0010_delay_alerts.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0010_delay_alerts.sql) | _pendiente_ | Tiempo máximo de traslado, hora de término de cada cruce y avisos manuales |
| 0011 | [`0011_push_and_travel_times.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0011_push_and_travel_times.sql) | _pendiente_ | Tiempo de traslado por tramo, suscripciones push y revisión de demoras en el servidor |
| 0012 | [`0012_runner_only_push.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0012_runner_only_push.sql) | _pendiente_ | Las notificaciones push son solo para corredores; la base también puede mandar avisos |
| 0013 | [`0013_no_delay_same_base.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0013_no_delay_same_base.sql) | 2026-11-15 | Un grupo que juega de nuevo en la misma base no cuenta como "en demora" |
| 0014 | [`0014_users_per_event.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0014_users_per_event.sql) | 2026-11-15 | Cada corredor/inductor pertenece a una Carrera; `events` entra a Realtime |
| 0015 | [`0015_audit_event_and_active_scoring.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0015_audit_event_and_active_scoring.sql) | 2026-11-15 | El registro de cambios guarda su Carrera; los inductores solo actúan en la Carrera activa |
| 0016 | [`0016_no_delay_when_resting.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0016_no_delay_when_resting.sql) | 2026-11-15 | Un grupo que descansa una ronda no recibe alerta de demora |
| 0017 | [`0017_hardening.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0017_hardening.sql) | 2026-11-15 | Hora del servidor, avisos con alcance y límite, auditoría sin ruido |
| 0018 | [`0018_profile_photo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0018_profile_photo.sql) | 2026-11-17 | Foto de cada usuario (`profiles.photo_path`) |
| 0019 | [`0019_clean_delete_privacy_and_base_alerts.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0019_clean_delete_privacy_and_base_alerts.sql) | 2026-11-17 | Borrado limpio, solo se elimina una Carrera desactivada, privacidad entre Carreras y de los puntajes, un usuario por grupo basta, avisos a la base |
| 0020 | [`0020_reset_on_deactivate.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0020_reset_on_deactivate.sql) | 2026-11-18 | Desactivar una Carrera reinicia todo su avance |
| 0021 | [`0021_team_contacts.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0021_team_contacts.sql) | 2026-11-19 | `team_contacts()`: el @ de los corredores de cada grupo de la propia Carrera |
| 0022 | [`0022_score_needs_arrival.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0022_score_needs_arrival.sql) | 2026-11-19 | Una base solo puede calificar si ya confirmó la llegada de los dos grupos |
| 0023 | [`0023_passports.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0023_passports.sql) | 2026-11-19 | Pasaporte personal del inductor: semestres con temática, un registro por persona y semestre, sellos guardados para siempre |
| 0024 | [`0024_passport_identity.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0024_passport_identity.sql) | 2026-11-19 | Identidad del pasaporte: comité (y su coordinador), generación, ingreso, apodo y símbolo |
| 0025 | [`0025_passport_pages.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0025_passport_pages.sql) | 2026-11-20 | Palabras de los coordinadores y de cada comité por inducción, foto de la base en el pasaporte, apodo y símbolo solo del coordinador |
| 0026 | [`0026_committee_coordinators.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0026_committee_coordinators.sql) | 2026-11-20 | Un comité puede tener más de un coordinador (Caos tiene dos) |
| 0027 | [`0027_more_committees.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0027_more_committees.sql) | 2026-11-21 | Una persona puede estar en más de un comité (los comités extra y cuáles coordina) |
| 0028 | [`0028_event_archives.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0028_event_archives.sql) | 2026-11-22 | Historial de puntajes: al desactivar una Carrera se guarda su tabla final y cada punto antes del reinicio |
| 0029 | [`0029_round_rotations.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0029_round_rotations.sql) | 2026-11-22 | Rotación de las bases: el coordinador avisa «ya pueden rotar» por ronda y cada base confirma que dejó ir a sus grupos |
| 0030 | [`0030_question_answers.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0030_question_answers.sql) | 2026-11-22 | Cada base tiene mínimo 5 preguntas, cada una con su respuesta (hasta 10) |
| 0031 | [`0031_targeted_alerts.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0031_targeted_alerts.sql) | 2026-11-22 | El aviso «apúrense» puede ir a un solo grupo del cruce (`alerts.team_id`) |
| 0032 | [`0032_event_phases.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0032_event_phases.sql) | 2026-11-22 | Los cuatro estados de la Carrera (`events.phase`), `event_action()`, las bases solo actúan con la Carrera Iniciada y el reloj de demora cuenta desde el aviso de rotación |
| 0033 | [`0033_alert_rate_and_title.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0033_alert_rate_and_title.sql) | 2026-11-22 | Límite de 15 s entre avisos de una base y la notificación dice «Aviso del coordi» |
| 0034 | [`0034_custom_seals.sql`](https://github.com/zdan13/CarreApp/blob/main/supabase/migrations/0034_custom_seals.sql) | 2026-11-22 | Sellos propios (`custom_seals`) y una carrera no puede tener más bases que sellos |
| 0035 | [`0035_inductor_admin.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0035_inductor_admin.sql) | 2026-11-22 | Ancestros, comités, grupos de carreras y temáticas manejados desde el panel |
| 0036 | [`0036_carreras_ciclo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0036_carreras_ciclo.sql) | 2026-11-22 | Código de carrera (2710, 2730, 2810…), carrera de prueba permanente, estado Finalizada, sin eliminar carreras e insignias globales |
| 0037 | [`0037_carrera_propia.sql`](https://github.com/zdan13/CarreApp/blob/main/supabase/migrations/0037_carrera_propia.sql) | 2026-11-22 | Temática y subtemáticas propias de cada carrera, comités y coordi por carrera y sellos propios con reglas de unicidad |
| 0038 | [`0038_sellos_por_induccion.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0038_sellos_por_induccion.sql) | 2026-11-22 | Cada sello pertenece a una inducción; sellos de base editables; sellos arbitrarios en la carrera de prueba |
| 0039 | [`0039_generaciones.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0039_generaciones.sql) | 2026-11-24 | Las generaciones con su sello, un catálogo global y permanente; la generación de cada persona se elige, no se escribe |
| 0040 | [`0040_taller_de_sellos.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0040_taller_de_sellos.sql) | 2026-11-25 | Cada sello solo puede ir en un elemento de su carrera y se va con él; el taller de sellos es el único lugar donde se crean |
| 0041 | [`0041_sin_sellos_de_grupo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0041_sin_sellos_de_grupo.sql) | 2026-11-25 | Los grupos no tienen sello: los representa su insignia |
| 0042 | [`0042_cancion_del_pasaporte.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0042_cancion_del_pasaporte.sql) | 2026-11-26 | La canción de cada persona en su pasaporte (un fragmento de 30 s de Apple Music); reemplaza al símbolo personal |
| 0043 | [`0043_carrera_de_la_persona.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0043_carrera_de_la_persona.sql) | 2026-11-26 | La carrera universitaria de cada persona y el ingreso que sale solo de su generación |
| 0044 | [`0044_inducciones_y_doble_programa.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0044_inducciones_y_doble_programa.sql) | 2026-11-26 | Cuántas inducciones lleva cada persona, el perfil deshabilitado en una inducción y el doble programa |
| 0045 | [`0045_inducciones_previas_y_entrada_automatica.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0045_inducciones_previas_y_entrada_automatica.sql) | 2026-11-26 | Las inducciones que cada persona ya llevaba y la entrada automática de los inductores activos a cada carrera nueva |
| 0046 | [`0046_enie_en_el_usuario.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0046_enie_en_el_usuario.sql) | 2026-11-26 | La ñ en el usuario (@) |
| 0047 | [`0047_cumpleanos_del_pasaporte.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0047_cumpleanos_del_pasaporte.sql) | 2026-11-26 | El cumpleaños de cada persona: el código y la edad del pasaporte |
| 0048 | [`0048_renombrar_carrera.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0048_renombrar_carrera.sql) | 2026-11-26 | Cambiar el nombre de una carrera sin dejar a nadie con el nombre viejo |
| 0049 | [`0049_tematica_unica.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0049_tematica_unica.sql) | 2026-11-26 | La temática es única por carrera: una carrera tiene una sola y una temática solo se usa una vez |
| 0050 | [`0050_eliminar_comite.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0050_eliminar_comite.sql) | 2026-11-28 | Eliminar un comité del catálogo (si nadie lo tiene en su pasaporte) |
| 0051 | [`0051_comites_descripcion.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0051_comites_descripcion.sql) | 2026-11-28 | La presentación general de cada comité: su descripción y su frase general |
| 0052 | [`0052_comites_color.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0052_comites_color.sql) | 2026-11-29 | El color de un comité a libre elección (`committees.color`, #rrggbb) |
| 0053 | [`0053_comites_logo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0053_comites_logo.sql) | 2026-11-29 | El logo de un comité hecho con una imagen subida en el taller de sellos (`committees.logo_path`) |
| 0054 | [`0054_renombrar_generacion.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0054_renombrar_generacion.sql) | 2026-11-29 | Cambiar el nombre de una generación en todas las personas que la tienen (`rename_generation`) |
| 0055 | [`0055_insignias_por_grupo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0055_insignias_por_grupo.sql) | 2026-11-29 | Una insignia por grupo de carreras (nace, se renombra y se va con el grupo) y la insignia general |
| 0056 | [`0056_color_del_grupo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0056_color_del_grupo.sql) | 2026-11-29 | El color de un grupo de carreras a libre elección (`career_groups.color`, #rrggbb) |
| 0057 | [`0057_endurecer_nombres_y_claves.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0057_endurecer_nombres_y_claves.sql) | 2026-11-30 | Tres cierres de la revisión: sin «/», «,» ni «+» en el nombre de una generación, la insignia general no se mueve y la ruta de la imagen de un comité sin «..» |
| 0058 | [`0058_carrera_de_prueba_propia.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0058_carrera_de_prueba_propia.sql) | 2026-12-08 | La carrera de prueba sale del semestre 2710: su propio semestre «PRUEBA», la temática inventada «Frutería (prueba)», sellos y fotos propios en `public/prueba/` y ningún inductor real |
| 0059 | [`0059_prueba_cinco_subtematicas.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0059_prueba_cinco_subtematicas.sql) | 2026-12-08 | La temática de prueba tiene una subtemática por grupo de carreras (5): suma «Andinas» con su sello y reparte una distinta a cada grupo |
| 0060 | [`0060_sellos_de_las_bases.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0060_sellos_de_las_bases.sql) | 2026-12-08 | Los sellos de las bases son un juego de hasta 15 por carrera y el coordi elige cuál imprime cada base (`bases.seal_key`, `set_base_seal`); una base sin sello imprime uno genérico con su nombre |
| 0061 | [`0061_sellos_subtematica_de_su_carrera.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0061_sellos_subtematica_de_su_carrera.sql) | 2026-12-08 | Un sello subido para las bases lleva una subtemática de SU carrera (o ninguna), no una cultura de Mitologías |
| 0062 | [`0062_coordi_de_la_carrera_es_el_del_comite.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0062_coordi_de_la_carrera_es_el_del_comite.sql) | 2026-12-09 | El coordi de la carrera es quien coordina el comité Carrera: la columna se mantiene sola |
| 0063 | [`0063_inductores_grupos_coordi_y_subtematicas.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0063_inductores_grupos_coordi_y_subtematicas.sql) | 2026-12-10 | Grupos de hasta tres, quien deja de ser coordi vuelve a correr y la subtemática de cada inductor sigue a Temática |
| 0064 | [`0064_palabras_con_firma.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0064_palabras_con_firma.sql) | 2026-12-10 | Las palabras del pasaporte, cinco textos por inducción, cada uno con la firma de quien lo escribió |
| 0065 | [`0065_cartas_por_coordi.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0065_cartas_por_coordi.sql) | 2026-12-10 | Una carta por cada coordi, las de cada coordi con su grupo de carreras y la firma de todos los coordis |
| 0066 | [`0066_firma_con_apodo.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0066_firma_con_apodo.sql) | 2026-12-10 | Las cartas se firman con el apodo y cada persona es de un solo grupo de carreras |
| 0067 | [`0067_rondas_de_descanso.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0067_rondas_de_descanso.sql) | 2026-12-11 | Rondas de descanso: en todas las bases solo se juega la pregunta |
| 0068 | [`0068_iniciar_exige_cruces.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0068_iniciar_exige_cruces.sql) | 2026-12-11 | Una carrera no se puede iniciar sin cruces |
| 0069 | [`0069_centro_de_avisos.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0069_centro_de_avisos.sql) | 2026-12-11 | Centro de avisos: avisos a todas las bases, todos los grupos, una base o un grupo, y «Entendido» |
| 0070 | [`0070_tope_de_recordatorios_de_demora.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0070_tope_de_recordatorios_de_demora.sql) | 2026-12-11 | Los avisos de demora se recuerdan cada 2 min, como máximo 4 veces por grupo |
| 0071 | [`0071_companeros_en_la_base.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0071_companeros_en_la_base.sql) | 2026-12-11 | El pasaporte dice con quién estás en la base (como ya decía con quién corres) |
| 0072 | [`0072_gente_del_pasaporte.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0072_gente_del_pasaporte.sql) | 2026-12-12 | El pasaporte enseña con foto a la pareja del grupo, al coordi y a los compañeros de cada comité y a la generación |
| 0073 | [`0073_texto_de_la_insignia.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0073_texto_de_la_insignia.sql) | 2026-12-23 | Cada insignia puede llevar el texto que el pasaporte enseña bajo la medalla, escrito por el coordinador |
| 0074 | [`0074_carrera_de_la_gente.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0074_carrera_de_la_gente.sql) | 2026-12-24 | El pasaporte sabe qué estudia cada persona que enseña, para mostrarlo al tocar su foto |
| 0075 | [`0075_cartas_largas.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0075_cartas_largas.sql) | 2026-12-31 | Las cartas del pasaporte pueden ser largas: de 700 a 3000 caracteres |
| 0076 | [`0076_carta_al_futuro.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0076_carta_al_futuro.sql) | 2026-12-31 | La carta a tu yo del futuro: queda sellada hasta que empiece la siguiente inducción |
| 0077 | [`0077_resultado_en_el_pasaporte.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0077_resultado_en_el_pasaporte.sql) | 2026-12-31 | La llegada en el pasaporte: puesto y encuentros, solo cuando la Carrera se finaliza |
| 0078 | [`0078_coordi_de_la_carrera.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0078_coordi_de_la_carrera.sql) | 2027-01-01 | Quién escribe y quién lee cada carta: «Carta de Sara», una de los neoinductores para cada persona del Chalecómite |
| 0079 | [`0079_hitos_de_la_carrera.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0079_hitos_de_la_carrera.sql) | 2027-01-01 | Los hitos que salen de la Carrera: barras, preguntas, minijuegos, barrida, puntuales y juez impecable |
| 0080 | [`0080_carta_a_los_coordis.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0080_carta_a_los_coordis.sql) | 2027-01-02 | La carta de los inductores a los coordis: una por inducción, la leen solo los coordis |
| 0081 | [`0081_los_coordis_no_ven_su_carta.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0081_los_coordis_no_ven_su_carta.sql) | 2027-01-02 | Los coordis no leen la carta que ellos les escriben a los inductores |
| 0082 | [`0082_la_generacion_firma_al_chalecomite.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0082_la_generacion_firma_al_chalecomite.sql) | 2027-01-02 | Lo que los neoinductores le escriben al Chalecómite lo firma toda su generación |
| 0083 | [`0083_los_osos.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0083_los_osos.sql) | 2027-01-02 | Los hitos chistosos de la maleta (quién perdió más, 3 a 0, los tres últimos, llegar tarde) y los de las bases |
| — | [`push_setup.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/push_setup.sql) | _pendiente_ | Guarda la clave del envío y programa la revisión cada 10 s (se corre una vez, con tu clave) |
| — | [`seed_admin.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/seed_admin.sql) | 2026-11-15 | Crea el primer administrador y la Carrera inicial (no es una migración; se corre una vez) |

---

## 0001 — Esquema inicial (2026-11-15)

**Qué crea**

- **Tipos:** `user_role` (admin, base, runner), `score_item` (barra, pregunta, minijuego), `match_status` (pending, in_progress, finished).
- **Tablas:** `events`, `profiles`, `teams`, `bases`, `base_questions`, `base_staff`, `team_runners`, `matches`, `match_scores`, `score_audit`.
- **Vista:** `team_standings` (ranking, con `security_invoker`).
- **Funciones de permisos:** `is_admin()`, `is_staff_of_match(match)`.
- **Triggers:**
  - `matches_validate` → `validate_match()`: coherencia de Carrera y un grupo por base por ronda.
  - `scores_validate` → `validate_score()`: ganador del cruce y quién puntuó.
  - `scores_after` → `after_score_change()`: auditoría y estado del cruce.
- **RLS:** activado en todas las tablas (20 políticas). Lectura para usuarios autenticados, escritura solo admin, salvo que la base puede **insertar** puntajes de sus cruces. La auditoría solo la lee el admin.
- **Tiempo real:** `match_scores` y `matches` en la publicación `supabase_realtime`.

**Por qué**
Ver [Modelo de datos](Modelo-de-datos) y [Roles y permisos](Roles-y-permisos).

**Verificación realizada**
- Probado antes de aplicar en un Postgres en memoria (PGlite): cruces repetidos (también con los grupos invertidos), grupo en dos bases en la misma ronda, base que puntúa cruce ajeno, base que edita un puntaje enviado, ganador que no pertenece al cruce, corrección por el admin con su rastro en la auditoría, y aislamiento de lectura de perfiles y auditoría.
- Aplicado en Supabase: respuesta *Success*; verificación posterior: 11 tablas/vistas en `public`, 20 políticas, 2 tablas en tiempo real.

**Cómo revertir (solo en desarrollo, borra todos los datos)**
```sql
drop view if exists public.team_standings;
drop table if exists public.score_audit, public.match_scores, public.matches,
  public.team_runners, public.base_staff, public.base_questions,
  public.bases, public.teams, public.profiles, public.events cascade;
drop function if exists public.is_admin(), public.is_staff_of_match(uuid),
  public.validate_match(), public.validate_score(), public.after_score_change();
drop type if exists public.user_role, public.score_item, public.match_status;
```

## 0002 — Fotos y validación de la Carrera (2026-11-15)

**Qué crea**
- **Storage:** bucket público `photos` (máx. 2 MB, solo JPG/PNG/WebP) y 4 políticas en `storage.objects`: solo el admin sube, reemplaza o borra.
- **Función** `event_problems(evento)`: lista lo que impide activar la Carrera (menos de 2 grupos o 1 base, grupo o base sin foto, base sin información o con menos de 3 preguntas).
- **Trigger** `events_validate_activation`: rechaza activar una Carrera incompleta. La regla vive en la base de datos, no solo en la pantalla.

**Por qué**
El admin sube fotos de grupos y bases, y la Carrera no debe poder activarse con datos a medias.

**Cómo aplicar**
Supabase > SQL Editor, con el rol por defecto `postgres`, pegar el archivo completo y Run. Si dice *must be owner* o falla RLS, ejecutar `reset role;` en la misma consulta.

**Cómo revertir**
```sql
drop trigger if exists events_validate_activation on public.events;
drop function if exists public.validate_event_activation(), public.event_problems(uuid);
drop policy if exists photos_admin_select on storage.objects;
drop policy if exists photos_admin_insert on storage.objects;
drop policy if exists photos_admin_update on storage.objects;
drop policy if exists photos_admin_delete on storage.objects;
-- el bucket se vacía y borra desde Storage en el panel
```

## 0003 — Reglas de personal (2026-11-15)

**Qué cambia**
- Trigger `base_staff_validate`: un inductor solo puede atender **una base por Carrera**.
- Trigger `team_runners_validate`: un corredor solo puede estar en **un grupo por Carrera**.
- `event_problems()` ahora exige **mínimo 2 corredores por grupo** y avisa de asignaciones repetidas que ya existieran.

**Por qué**
Se detectó que un inductor podía quedar asignado a dos bases a la vez. La regla vive en la base de datos, no solo en la pantalla.

**Verificación**
Probado en Postgres en memoria: rechaza al inductor en dos bases y al corredor en dos grupos, y la validación reporta grupos con menos de 2 corredores. Las filas repetidas que ya existan no se borran: aparecen como pendiente en la pestaña Carrera para corregirlas a mano.

**Cómo revertir**
```sql
drop trigger if exists base_staff_validate on public.base_staff;
drop trigger if exists team_runners_validate on public.team_runners;
drop function if exists public.validate_base_staff(), public.validate_team_runner();
-- event_problems() vuelve a su versión de 0002 volviendo a ejecutar esa función
```

## 0004 — Sin empates por ítem (2026-11-15)

**Qué cambia** Restricción `match_scores_winner_required`: `winner_team_id` no puede ser nulo. Es `NOT VALID`, así que rige para puntajes nuevos o editados y no falla por filas de prueba antiguas.

**Por qué** En la Carrera nunca hay empate en un ítem; la pantalla ya no lo ofrece y la base de datos lo garantiza.

**Cómo revertir**
```sql
alter table public.match_scores drop constraint match_scores_winner_required;
```

## 0005 — Calificar en orden (2026-11-15)

**Qué cambia** `validate_score()` rechaza el puntaje de un inductor de base si su misma base tiene una ronda anterior sin terminar (sin los 3 ítems). El coordinador no tiene esta restricción.

**Por qué** La base solo debe calificar la ronda en curso; el orden se garantiza también en la base de datos.

**Verificación** Probado en Postgres en memoria: la ronda 2 se rechaza mientras la 1 esté incompleta, se acepta al terminar la 1, y el admin puede puntuar fuera de orden.

**Cómo revertir** Volver a ejecutar `validate_score()` de `0001` (sin el bloque de la ronda anterior).

## 0006 — Ítems invalidados (2026-11-15)

**Qué cambia**
- `match_scores.voided`: el coordinador puede marcar un ítem (barra, pregunta o minijuego) como **invalidado** cuando no se alcanza a jugar. Nadie suma por ese ítem.
- Restricción `match_scores_winner_or_void` (reemplaza a `match_scores_winner_required`): un puntaje tiene ganador, o está invalidado y no tiene ganador. Sigue sin haber empates.
- `validate_score()`: solo el admin puede invalidar. Una base no puede puntuar un ítem invalidado (ya existe la fila del ítem).
- `after_score_change()`: un ítem invalidado cuenta como resuelto, así que el cruce termina cuando sus 3 ítems están puntuados o invalidados.
- `score_audit.old_voided` / `new_voided`: el registro de cambios muestra las invalidaciones.

**Por qué**
Por falta de tiempo puede no jugarse una barra o un minijuego. El coordinador invalida el ítem (incluso antes de que llegue la ronda) y la base solo califica lo que queda; si se invalidan los 3, la base pasa a la siguiente ronda.

**Verificación** Probado en Postgres en memoria: la base no puede invalidar ni puntuar un ítem invalidado; con 2 ítems invalidados el cruce termina al calificar el tercero; el ranking no cuenta los invalidados; la auditoría los registra.

**Cómo revertir**
```sql
alter table public.match_scores drop constraint match_scores_winner_or_void;
delete from public.match_scores where voided;
alter table public.match_scores drop column voided;
alter table public.score_audit drop column old_voided, drop column new_voided;
-- y volver a ejecutar validate_score() y after_score_change() de 0005 / 0001
```

## 0007 — Llegada de los grupos y foto de la base (2026-11-15)

**Qué cambia**
- `matches.arrived_at` y la función `confirm_arrival(cruce)`: la base confirma que **llegaron ambos grupos**; el cruce pasa a *en juego* y queda la hora. Solo la base de ese cruce (o el admin) puede llamarla; la base no recibe permiso general de escritura sobre `matches`.
- `after_score_change()`: un cruce con llegada confirmada sigue *en juego* aunque se borren sus puntajes.
- Política `bases_staff_update` y trigger `bases_restrict_staff_update`: un inductor puede cambiar **solo la foto** de su base (por ejemplo si se mueve por lluvia); cambiar nombre, información u otro dato lo rechaza el trigger.
- Storage: los inductores de base pueden subir fotos a la carpeta `bases/`.

**Verificación** Probado en Postgres en memoria: otra base no puede confirmar la llegada; el estado pasa a en juego y se mantiene; el inductor cambia la foto de su base pero no el nombre ni la foto de otra base. Las políticas de Storage no se pueden probar ahí y se validan al aplicarlas.

**Cómo revertir**
```sql
drop policy if exists photos_staff_insert on storage.objects;
drop policy if exists photos_staff_select on storage.objects;
drop trigger if exists bases_restrict_staff_update on public.bases;
drop function if exists public.restrict_base_staff_update();
drop policy if exists bases_staff_update on public.bases;
drop function if exists public.confirm_arrival(uuid);
alter table public.matches drop column arrived_at;
-- y volver a ejecutar after_score_change() de 0006
```

## 0008 — Información de la base privada (pendiente de aplicar)

**Qué cambia**
- Nueva tabla `base_details` (`base_id`, `info`): la información que se da en la base sale de `bases` (columna `info` eliminada, datos copiados) y solo la leen el **admin y los inductores de esa base**; solo el admin escribe.
- `base_questions`: la lectura pasa de "todos" a **admin e inductores de esa base**.
- Función `is_staff_of_base(base)`.
- `event_problems()` y `restrict_base_staff_update()` se actualizan al nuevo lugar de la información.
- `bases` entra a la publicación de tiempo real, para que los corredores vean al instante el cambio de foto de una base.

**Por qué**
Los corredores solo deben ver el nombre y la foto de la base. Ocultarlo en la pantalla no basta: aquí lo impide la base de datos.

**Verificación** Probado en Postgres en memoria: un corredor no lee ni la información ni las preguntas pero sí el nombre y la foto de las bases; un inductor ve solo lo de su base; el admin ve todo y escribe; la información existente se copia sin pérdida.

**Importante** El código de esta versión ya usa `base_details`: aplicar el SQL justo después del despliegue.

**Cómo revertir**
```sql
alter table public.bases add column info text;
update public.bases b set info = d.info from public.base_details d where d.base_id = b.id;
drop table public.base_details;
drop policy base_questions_read on public.base_questions;
create policy base_questions_read on public.base_questions for select to authenticated using (true);
drop function public.is_staff_of_base(uuid);
alter publication supabase_realtime drop table public.bases;
-- y volver a ejecutar event_problems() de 0003 y restrict_base_staff_update() de 0007
```

## 0009 — Mapa y GPS (2026-11-15)

**Qué cambia**
- `bases.lat` / `bases.lng`: ubicación de cada base. La fija el coordinador, o la propia base si se mueve (el trigger de `0007` ya le permite cambiar solo foto y ubicación).
- Tabla `team_locations` (una fila por grupo con su **última** ubicación: lat, lng, precisión, rumbo, velocidad, hora). El servidor pone quién la envió y la hora (trigger `team_locations_stamp`).
- RLS: **solo el corredor designado para el GPS de ese grupo** escribe su fila; lo lee el coordinador (todas) y ese corredor (solo la de su grupo, necesario para el *upsert*). Las demás bases y corredores no ven la ubicación de nadie.
- `team_locations` entra a la publicación de tiempo real (mueve los marcadores del mapa del coordinador al instante).

**Por qué**
Mapa en vivo del coordinador (Bloque 6). Un solo corredor por grupo transmite; la ubicación es privada.

**Verificación** Probado en Postgres en memoria: el designado sube y actualiza la ubicación de su grupo, no la de otro; un corredor no designado no escribe ni lee; la base no lee ubicaciones y sí fija la ubicación de su base; el admin lee todo; el servidor sella quién y cuándo; coordenadas fuera de rango se rechazan.

**Cómo revertir**
```sql
drop table public.team_locations;
drop function public.stamp_team_location();
alter table public.bases drop column lat, drop column lng;
```

## 0010 — Alertas de demora (pendiente de aplicar)

**Qué cambia**
- `events.max_travel_minutes` (1 a 120, por defecto 10): el tiempo máximo de traslado entre bases lo configura el coordinador.
- `matches.finished_at`: hora en que un cruce terminó (sus 3 ítems puntuados o invalidados). `after_score_change()` la guarda y la borra si el cruce deja de estar terminado. Los cruces ya terminados toman la hora de su último puntaje.
- Tabla `alerts` (aviso manual del coordinador para un cruce): la leen los usuarios autenticados y **solo el coordinador** crea o borra. Entra a tiempo real.

**Por qué**
Avisar a los corredores y a la base cuando un grupo tarda demasiado entre bases. Cuánto lleva un grupo en camino se calcula como "ahora menos la hora en que terminó su cruce anterior", mientras la base no confirme que llegaron ambos.

**Verificación** Probado en Postgres en memoria: la hora de término se guarda y se limpia con el estado del cruce; el máximo fuera de rango se rechaza; el admin crea avisos, el corredor y la base solo los leen y no los crean; un mensaje vacío se rechaza.

**Importante** El código de esta versión ya lee `max_travel_minutes`: aplicar el SQL justo después del despliegue.

**Cómo revertir**
```sql
drop table public.alerts;
alter table public.matches drop column finished_at;
alter table public.events drop column max_travel_minutes;
-- y volver a ejecutar after_score_change() de 0007
```

## 0011 — Traslado por tramo y notificaciones push (pendiente de aplicar)

**Qué cambia**
- `base_travel_times`: tiempo máximo de cada **tramo** (de una base a otra). Un tramo sin tiempo propio usa el general de la Carrera (`events.max_travel_minutes`). Lo lee cualquiera, solo el admin lo escribe.
- `push_subscriptions`: una fila por teléfono suscrito a notificaciones. Se guardan y quitan con las funciones `save_push_subscription` / `remove_push_subscription` (si el teléfono lo usó otra persona, pasa a quien entró ahora).
- `push_config`: dirección y clave del envío; ningún usuario de la app puede leerla.
- `push_send()`: llama a `/api/push` en Vercel con la clave. Solo la usan las funciones de abajo.
- `check_delays()`: revisa, **cada 10 segundos**, qué grupos superaron el tiempo de su tramo sin que la base confirme la llegada, y manda la notificación al corredor, a la base y al coordinador. Solo llama a Vercel si hay alguna demora.
- Trigger en `alerts`: el aviso manual del coordinador también sale como notificación.

**Cómo activar las notificaciones (una vez)**
1. En Vercel agregar `VAPID_PUBLIC_KEY`, `VITE_VAPID_PUBLIC_KEY` (la misma), `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` y `PUSH_SECRET`, y hacer *Redeploy*. Las claves VAPID se generan con `npx web-push generate-vapid-keys`.
2. Ejecutar `0011` y después `supabase/push_setup.sql` (poniendo en él el mismo valor de `PUSH_SECRET`).

**Verificación** Probado en Postgres en memoria (con el envío simulado): sin configuración o con la Carrera inactiva no se llama a nadie; con una demora se manda una sola llamada con la clave y tres avisos (corredor, base, coordinador); el tiempo del tramo cambia el umbral; si la base confirma la llegada, deja de avisar; el aviso manual llega a los tres destinatarios correctos; un corredor no puede ejecutar la revisión ni escribir tiempos. El envío real y el programador (`pg_cron`) se validan al activarlos.

**Cómo revertir**
```sql
select cron.unschedule(jobid) from cron.job where jobname = 'check-delays';
drop trigger alerts_after_insert on public.alerts;
drop function public.alerts_push(), public.check_delays(), public.push_send(jsonb),
  public.save_push_subscription(text, text, text), public.remove_push_subscription(text);
drop table public.push_config, public.push_subscriptions, public.base_travel_times;
```

## 0012 — Notificaciones solo para corredores (pendiente de aplicar)

**Qué cambia**
- `check_delays()` y el aviso manual mandan la notificación **solo a los corredores** de los grupos implicados (antes también a la base y al coordinador).
- Política `alerts_base_insert`: la base puede mandar avisos a los grupos de **sus propios cruces** (antes solo el coordinador).

**Por qué**
Quienes tienen que apurarse son los corredores; el coordinador y la base son quienes mandan los avisos.

**Verificación** Probado en Postgres en memoria (envío simulado): una demora genera un solo aviso para los corredores del grupo; el aviso manual llega a los corredores de los dos grupos y a nadie más; la base del cruce puede enviar avisos, otra base o un corredor no.

**Cómo revertir** Volver a ejecutar `check_delays()` y `alerts_push()` de `0011` y `drop policy alerts_base_insert on public.alerts;`.

## 0013 — Sin demora si el grupo no camina

**Qué cambia** `check_delays()` ignora a un grupo cuya siguiente base es **la misma** donde ya está (`p.base_id <> m.base_id`). La versión de la app (`lateTeams` en `src/lib/delays.ts`) tiene la misma regla.

**Por qué** Lo encontró la suite de pruebas: con pocas bases es normal que un grupo juegue dos rondas seguidas en la misma base. Ese grupo recibía "Llevas N min en el traslado" y la notificación cada 30 s sin haberse movido, solo porque su rival tardaba en llegar. Ahora solo avisan los grupos que de verdad tienen que caminar a otra base.

**Verificación** `tests/db/alerts.test.ts` ("does NOT warn a group whose next match is at the same base…"), `tests/unit/delays.test.ts` y la prueba de paridad cliente/servidor.

**Cómo revertir** Volver a ejecutar `check_delays()` de `0012_runner_only_push.sql`.

## 0014 — Usuarios por Carrera

**Qué cambia** `profiles.event_id` (la Carrera del corredor o inductor; el coordinador no tiene). Los usuarios existentes se asignan a la Carrera donde ya trabajan (la más reciente si estaban en varias). `validate_team_runner()` y `validate_base_staff()` rechazan asignar a alguien de otra Carrera ("Ese usuario pertenece a otra Carrera.") y adoptan para la Carrera a quien aún no tenía. `events` entra a la publicación de Realtime.

**Por qué** Los usuarios se compartían entre Carreras: todas las listas de corredores e inductores mostraban a todos. Ahora cada Carrera tiene los suyos (Usuarios, Grupos y Bases solo listan los de la Carrera elegida; los usuarios creados antes y sin asignación aparecen en "Sin Carrera asignada" para adoptarlos o eliminarlos). Con `events` en Realtime, activar o desactivar la Carrera llega de inmediato a corredores y bases.

**Verificación** `tests/db/rules.test.ts` ("keeps users inside their own Carrera…"). En Supabase: `select count(*) from public.profiles where role <> 'admin' and event_id is null;` → usuarios sin Carrera (deberían ser solo los que nunca fueron asignados).

**Cómo revertir** `alter table public.profiles drop column event_id;`, volver a ejecutar las dos funciones de `0003_staff_rules.sql` y `alter publication supabase_realtime drop table public.events;`.

## 0015 — Registro por Carrera y calificación solo en la activa

**Qué cambia** `score_audit.event_id` (se llena solo con un trigger, también en las filas anteriores y las de cruces borrados quedan sin Carrera solo si ya estaban huérfanas). `is_staff_of_match()` exige que la Carrera del cruce sea la activa: un inductor no puede calificar, confirmar llegada ni enviar avisos en una Carrera apagada. El coordinador no cambia: puede corregir cualquier Carrera.

**Por qué** La pantalla de Puntajes pedía el registro de todas las Carreras (últimas 500 filas) y filtraba en el navegador: una Carrera antigua podía verse vacía y los cruces borrados perdían su rastro. Y nada impedía a un inductor de una Carrera apagada calificar llamando a la API.

**Verificación** `tests/db/carreras.test.ts` ("what a switched-off Carrera allows" y "score audit log per Carrera"). En Supabase: `select count(*) from public.score_audit where event_id is null;` (solo deberían quedar filas de cruces ya borrados antes de esta migración).

**Cómo revertir** `alter table public.score_audit drop column event_id;`, `drop trigger score_audit_event on public.score_audit; drop function public.audit_set_event();` y volver a crear `is_staff_of_match()` como en `0001_initial_schema.sql`.

## 0016 — Sin demora si el grupo descansa

**Qué cambia** `check_delays()` solo considera a un grupo cuyo último cruce fue en la ronda **inmediatamente anterior** (`p.round_number = m.round_number - 1`). `lateTeams` (`src/lib/delays.ts`) tiene la misma regla.

**Por qué** Lo encontró la tercera ejecución del agente de pruebas: con número impar de grupos, o más grupos que el doble de bases, un grupo descansa una ronda y su tiempo de descanso contaba como traslado: sus corredores recibían sonido y notificación cada 30 s sin estar tarde. Si hace falta apurar a alguien en ese caso, el coordinador o la base avisan a mano.

**Verificación** `tests/db/alerts.test.ts`, `tests/db/edge.test.ts` ("does not push the runners of a group that rests…"), `tests/unit/delays-edge.test.ts` y la prueba de paridad cliente/servidor.

**Cómo revertir** Volver a ejecutar `check_delays()` de `0013_no_delay_same_base.sql`.

## 0017 — Endurecimiento

**Qué cambia**
- `server_now()`: la hora del servidor. La app corrige el reloj del teléfono con ella (`src/lib/clock.ts`) para las alertas de demora.
- **Avisos** (`alerts`): los lee solo el coordinador, los corredores de ese cruce y el inductor de su base (antes cualquier usuario); una base solo puede avisar con el `event_id` de su propio cruce; y una base no puede enviar más de un aviso cada 20 s al mismo cruce (el coordinador no tiene límite).
- **Auditoría**: si solo cambia "quién calificó" (por ejemplo, se elimina a un inductor), `after_score_change()` ya no escribe filas "Corrigió".

**Por qué** Tercera ejecución del agente de pruebas: un reloj de teléfono desajustado daba alarmas falsas (o escondía una real); cualquier usuario leía todos los avisos y una base podía inundar de notificaciones a sus corredores; y eliminar a un inductor llenaba el registro de correcciones falsas.

**Verificación** `tests/db/edge.test.ts` ("hides the alerts…", "refuses an alert whose event_id…", "limits a base…", "server clock", "deleting an inductor…").

**Cómo revertir** `drop function public.server_now();` y `drop trigger alerts_rate_limit on public.alerts; drop function public.alerts_rate_limit();`; recrear las políticas `alerts_read` (`using (true)`) y `alerts_base_insert` como en `0012_runner_only_push.sql`; `drop function public.is_runner_of_match(uuid);` y volver a ejecutar `after_score_change()` de `0010_delay_alerts.sql`.

## 0018 — Foto de cada usuario

**Qué cambia** `profiles.photo_path` (texto, opcional): la foto de la persona, en la carpeta `users/` del bucket `photos`. El coordinador la sube desde *Usuarios* (botón de cámara en cada persona) y se ve en lugar de la inicial en la cabecera de la persona y en la lista.

**Por qué** Personalizar la app: cada corredor e inductor ve su propia foto junto a su nombre.

**Verificación** `tests/db/profile-photo.test.ts`. La app sigue funcionando sin esta migración (entrar y listar usuarios leen el perfil sin la foto si la columna no existe), pero subir fotos falla hasta aplicarla.

**Cómo revertir** `alter table public.profiles drop column photo_path;` (las imágenes quedan en el almacenamiento).

## 0019 — Borrado limpio, privacidad y avisos a la base

**Qué cambia**
- **Borrado limpio:** `after_score_change()` ya no audita el borrado de un puntaje cuando su cruce ya no existe (el caso de eliminar toda una Carrera); y se borran las filas de `score_audit` sin Carrera que ya habían quedado. Eliminar una Carrera no deja nada.
- **Solo se elimina una Carrera desactivada:** el trigger `events_delete_guard` lo exige en la base de datos ("Desactiva la Carrera antes de eliminarla.").
- **Privacidad entre Carreras:** `events`, `teams`, `bases`, `matches` y `base_travel_times` solo los lee el coordinador o quien pertenece a esa Carrera (`my_event_id()`); `team_runners` y `base_staff` solo los ve cada persona (su propia fila).
- **Nadie sabe quién va ganando:** `match_scores` (y por tanto `team_standings`, que respeta esas políticas) solo lo leen el coordinador, el inductor de esa base y los corredores de ese cruce.
- **Un usuario por grupo basta:** `event_problems()` exige al menos 1 corredor (antes 2), para que la pareja comparta un solo usuario.
- **Avisos a la base:** `alerts.target` (`groups` por defecto, o `base`). Con `base` llegan como notificación a los inductores de la base del cruce; los corredores no los ven y una base no puede mandarlos.

**Por qué** Eliminar una Carrera dejaba 45 filas huérfanas; la privacidad entre Carreras era solo un filtro del teléfono; los puntajes eran legibles por todos aunque la app no los mostrara; el coordinador necesita apurar a una base que se demora en un juego.

**Verificación** `tests/db/privacy-0019.test.ts`, `tests/db/simulacro.test.ts` (sección 5: eliminar la Carrera no deja nada ni siquiera en el registro) y las pruebas de permisos. En Supabase: `select count(*) from public.score_audit where event_id is null;` debe dar 0.

**Cómo revertir** Recrear las políticas `*_read` con `using (true)` (como en `0001` y `0011`), `scores_read` con `using (true)`, `drop trigger events_delete_guard on public.events;`, `alter table public.alerts drop column target;`, restaurar `alerts_push()` de `0012`, `alerts_read`/`alerts_base_insert` de `0017`, `event_problems()` de `0008` y `after_score_change()` de `0017`; `drop function public.my_event_id();`.

## 0020 — Desactivar reinicia el avance

**Qué cambia** Al pasar una Carrera de activa a desactivada, el trigger `events_reset_on_deactivate` llama a `reset_event_progress()`: borra los puntajes, el registro de cambios, los avisos y las ubicaciones de los grupos, y cada cruce vuelve a "pendiente" sin llegada confirmada. **Se conserva** lo que se preparó: grupos, bases, usuarios, fotos, tiempos de traslado y el cronograma.

**Por qué** Al desactivar y volver a activar una Carrera, seguía "como si nada" (con los puntajes y llegadas de antes). Ahora se reinicia por completo y arranca desde cero.

**Verificación** `tests/db/carreras.test.ts` ("deactivating a Carrera resets its whole progress"), `tests/db/simulacro.test.ts` (sección 5) y `tests/db/edge.test.ts`. En Supabase, tras desactivar una Carrera: `select count(*) from public.match_scores where match_id in (select id from public.matches where event_id = '<id de la Carrera>');` debe dar 0.

**Cómo revertir** `drop trigger events_reset_on_deactivate on public.events; drop function public.events_reset_on_deactivate(); drop function public.reset_event_progress(uuid);` (lo ya reiniciado no se recupera).

## 0021 — El @ de los demás equipos (2026-11-19)

**Qué cambia** Función `public.team_contacts()` (`security definer`, solo `authenticated`) que devuelve `(team_id, username)` de los corredores de los grupos de la Carrera de quien la llama. La pueden llamar los corredores (solo ven su propia Carrera) y el coordinador (ve todo); los inductores reciben una lista vacía y el rol anónimo no tiene permiso.

**Por qué** La pantalla *Top* del corredor abre una ficha de cada equipo (foto grande y @ de su corredor) para poder encontrarlo en la Carrera. Un corredor solo veía su propia fila de `team_runners` y su propio perfil, así que no había forma de saber el @ de los demás sin abrir esas tablas. La función entrega únicamente el usuario: ni nombre, ni foto, ni puntos.

**Verificación** `tests/db/team-contacts-0021.test.ts` (lista los grupos de la propia Carrera, no los de otra, no sirve a la base ni a anónimos, el coordinador ve todo). Sin la migración la app sigue funcionando: la ficha del equipo sale sin @.

**Aplicada en producción el 2026-11-19** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor).

**Cómo revertir** `drop function public.team_contacts();`

## 0022 — Calificar exige la llegada confirmada (2026-11-19)

**Qué cambia** `validate_score()` (el disparador de `match_scores`) rechaza el INSERT de una base si `matches.arrived_at` está vacío: *"Primero confirma que llegaron los dos grupos a tu base."* El coordinador no está obligado (puede cargar o corregir resultados a mano). El resto de la función es idéntico a la de `0006` (ganador dentro del cruce, solo el coordinador invalida, orden de rondas).

**Por qué** La sexta ejecución del tester (`qa-visa-privacy.test.ts`) mostró que la base de datos aceptaba un puntaje sin llegada confirmada: el primer puntaje pasaba el cruce a *en juego* con `arrived_at` vacío, así que las demoras, el registro de operaciones y la hora de llegada quedaban incompletos. Solo la pantalla escondía los botones. La pantalla de la base ahora también exige `arrived_at` para mostrar las etapas.

**Verificación** `tests/db/qa-visa-privacy.test.ts` (*0022*: la base es rechazada antes de confirmar y el rechazo no cambia el cruce; confirma y califica; el coordinador califica sin llegada). Las demás pruebas (`playMatch` confirma la llegada antes de calificar) siguen pasando sin cambios.

**Aplicada en producción el 2026-11-19** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor).

**Cómo revertir** Volver a crear `validate_score()` con el cuerpo de `0006_void_items.sql`.

## 0023 — El pasaporte personal del inductor

**Qué cambia**
- Tabla `terms` (semestre: `name` único, `theme` = la temática, p. ej. `mitologias`, y `is_current`; **un solo semestre vigente** por índice único parcial). `events.term_id` (columna nueva): cada Carrera nueva queda en el semestre vigente (trigger `events_default_term`).
- Tabla `passports` (la persona: `id` = su usuario en `auth.users`, `username`, `full_name`, `photo_path`). **No tiene fila en `profiles`**: el usuario personal no es corredor, base ni coordinador de la operación en vivo, así que ninguna política le da filas de grupos, bases, cruces ni puntajes.
- Tabla `passport_records` (el registro de **un semestre**: `role` corredor / base / coordinador, `career`, `culture`, `team_id` si corre, `base_id` si es base). Único por `(passport_id, term_id)`; solo un corredor tiene grupo y solo una base tiene base (`check`); un grupo tiene **como máximo dos personas** y el grupo o la base deben ser de una Carrera **del mismo semestre** (trigger `validate_passport_record`).
- Tabla `passport_stamps` (los sellos que se guardan para siempre: `kind` visited / hosted / coordinated, nombre de la Carrera y de la base, ronda y hora). `archive_event_stamps(evento)` los escribe y **corre antes** de que la desactivación reinicie la Carrera (`events_archive_stamps` va antes que `events_reset_on_deactivate` porque los disparadores se ejecutan en orden alfabético): corredores reciben un sello por cada cruce que su grupo terminó, bases por cada cruce terminado en su base y coordinadores del semestre uno por la Carrera, solo si se jugó algo. Volver a activar y terminar la misma Carrera no duplica sellos.
- RLS: cada persona lee solo **su** pasaporte, sus registros y sus sellos; `terms` lo lee cualquier usuario autenticado; el coordinador lo gestiona todo.
- `my_passport_context()` (mi grupo con el nombre de con quién corro, mi base y mi Carrera) y `my_live_stamps()` (los sellos que ya gané en la Carrera activa): solo nombres y cruces terminados, ni puntos ni el cruce.
- No toca el enum `user_role` ni `profiles`.

**Por qué** El coordinador de cada semestre sube el Excel de inductores (nombre y carrera) y la app crea un usuario personal por persona. Ese @ abre un pasaporte propio con su carrera, su cultura según la temática del semestre y los sellos de su paso por la Carrera, que debe seguir ahí semestre tras semestre aunque el avance de cada Carrera se reinicie al desactivarla. Cada persona puede correr en un semestre y ser base en otro, por eso el registro es por semestre. El usuario del grupo (el que entra a la operación) sigue siendo aparte.

**Verificación** `tests/db/passports-0023.test.ts` (20 pruebas: semestre vigente único, privacidad entre personas y frente a la operación, un registro por semestre, máximo dos por grupo, mismo semestre, archivado antes del reinicio, sin duplicados, sin sellos si no se jugó, sellos que sobreviven al borrar la Carrera, contexto y sellos en vivo). En Supabase: `select count(*) from public.terms;` debe responder (0 al inicio).

**Aplicada en producción el 2026-11-19** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor).

**Cómo revertir** `drop trigger events_archive_stamps on public.events; drop trigger events_default_term on public.events; alter table public.events drop column term_id; drop function public.my_live_stamps(); drop function public.my_passport_context(); drop function public.events_archive_stamps(); drop function public.archive_event_stamps(uuid); drop function public.events_default_term(); drop table public.passport_stamps, public.passport_records, public.passports, public.terms cascade; drop function public.validate_passport_record();` (se pierden los pasaportes y sus sellos).

## 0024 — La identidad del pasaporte personal

**Qué cambia**
- `passport_records.committee` (uno de los cinco comités de la inducción: la app guarda la clave, p. ej. `clausura`) y `committee_lead` (el coordinador del comité, que recibe el sello dorado). Un comité tiene **un solo coordinador por semestre** (índice único parcial en `(term_id, committee)`) y solo alguien con comité puede coordinarlo (`check`).
- `passports.generation` y `passports.joined_term` (generación y cuándo entró a la inducción: los pone el coordinador) y `passports.nickname`, `symbol`, `symbol_label` (apodo y símbolo: los pone cada persona). Todos con límite de largo y, el símbolo, de formato (`^[a-z0-9-]{2,24}$`).
- Una política nueva (`passports_self_update`) deja a cada persona actualizar **su** fila de `passports`, y el disparador `passports_guard` solo le deja tocar el apodo y el símbolo: el nombre, el @, la foto, la generación y el ingreso siguen siendo del coordinador (que puede cambiar todo). El servidor, con la llave de servicio (sin usuario), cambia el @ cuando la persona lo pide con su contraseña (`api/account.ts`). Los registros por semestre (rol, comité…) siguen siendo solo del coordinador.

**Por qué** El pasaporte personal necesita decir a qué comité pertenece cada inductor (cinco comités, cada uno con su coordinador y su sello), de qué generación es, cuándo entró a la inducción y dejar que cada quien ponga su apodo y su símbolo. Sin esta migración la app sigue funcionando (el pasaporte abre sin esos datos y *Inductores* avisa que falta).

**Verificación** `tests/db/passport-identity-0024.test.ts` (comité y coordinador únicos por semestre, la persona no puede tomar comité ni coordinar, qué edita cada lado, límites) y `tests/api/account.test.ts` (cambio de @ y contraseña).

**Cómo revertir** `drop trigger passports_guard on public.passports; drop function public.passports_guard(); drop policy passports_self_update on public.passports; drop index public.passport_records_committee_lead; alter table public.passport_records drop column committee_lead, drop column committee; alter table public.passports drop column nickname, drop column symbol, drop column symbol_label, drop column generation, drop column joined_term;` (se pierden esos datos).

## 0025 — Las páginas del pasaporte

**Qué cambia**
- `terms.welcome`: las palabras de los coordinadores a sus inductores **en esa inducción** (salen en la página de la inducción de cada pasaporte).
- Tabla `term_committees` (`term_id`, `committee`, `message`): las palabras de cada comité, por inducción. Las lee cualquier usuario con sesión y solo las escribe el coordinador. Se borran con su inducción.
- `my_passport_context()` también devuelve `base_photo_path` (la foto de la base de quien la atiende: es su sello dorado).
- El apodo, el símbolo y su nombre **se ponen una sola vez y no se vuelven a cambiar**: se quita la política `passports_self_update` de 0024, así que nadie edita su propia fila y solo el coordinador (o el servidor) los pone o corrige.

**Por qué** El pasaporte es el de toda la vida de la persona en la inducción: la cubierta y la página de identidad son generales (sin temática, comité, papel ni pareja) y cada inducción trae sus propias páginas, con su temática (Mitologías solo es la de la 2710). Esas páginas necesitan las palabras de los coordinadores y de cada comité, y el sello dorado con la foto necesita la de la base. Sin esta migración el pasaporte abre igual, sin esas palabras, y *Inductores* avisa que falta.

**Verificación** `tests/db/passport-pages-0025.test.ts` (palabras de la inducción y de los comités, límites, quién lee y quién escribe, nadie edita su pasaporte, foto de la base en el contexto).

**Cómo revertir** `drop function public.my_passport_context(); drop table public.term_committees; alter table public.terms drop column welcome;` y volver a crear `my_passport_context()` y la política `passports_self_update` de 0023 / 0024.

## 0026 — Más de un coordinador por comité

**Qué cambia** Se quita el índice único `passport_records_committee_lead` de 0024: un comité puede tener varios coordinadores (Caos tiene dos) y todos reciben el sello dorado.

**Por qué** La regla de "un solo coordinador por comité" no era cierta en la inducción real.

**Verificación** `tests/db/passport-identity-0024.test.ts` (dos coordinadores del mismo comité) y `tests/static/passports.test.ts`.

**Cómo revertir** `create unique index passport_records_committee_lead on public.passport_records (term_id, committee) where committee_lead;` (falla si ya hay dos coordinadores en un comité).

## 0027 — Más de un comité por persona

**Qué cambia** `passport_records.extra_committees` (los demás comités de la persona) y `extra_leads` (los de esos que coordina, con sello dorado). El comité principal sigue en `committee` / `committee_lead`. Dos `check`: cada comité es una clave en minúsculas y los que coordina están entre los que tiene.

**Por qué** Hay quien coordina dos comités (Caos y Meraki) o es miembro de uno y además del de Bienvenida. Sin esta migración el pasaporte abre igual pero solo con el comité principal, e *Inductores* avisa que falta.

**Verificación** `tests/db/passport-more-committees-0027.test.ts`.

**Cómo revertir** `alter table public.passport_records drop column extra_committees, drop column extra_leads;` (se pierden esos datos).

## 0028 — El historial de puntajes

**Qué cambia** Tabla `event_archives` (`event_name`, `term_name`, `archived_at`, `matches_played`, `standings` y `results` en `jsonb`) y el disparador `events_archive_scores`. Al desactivar una Carrera que ya tuvo puntos, antes del reinicio de la 0020, se guarda la tabla final de los grupos y cada punto de cada cruce, con los nombres del grupo y de la base escritos tal cual. Cada vez que se desactiva después de jugarse de nuevo, se guarda otra copia. Si la Carrera nunca se jugó, no guarda nada. Si luego se borra la Carrera, el historial queda (`event_id` pasa a nulo). Solo el coordinador la lee y la borra (RLS); la función no la puede llamar la app. El nombre del disparador va antes de `events_archive_stamps` y de `events_reset_on_deactivate`.

**Por qué** Las Carreras no se eliminan: quedan desactivadas como historial del coordinador, pero desactivar reinicia sus puntajes. Con esto el historial conserva también quién ganó cada cruce. La pantalla *Historial* del panel lo muestra.

**Verificación** `tests/db/event-archives-0028.test.ts` (copia antes del reinicio, nada si no se jugó, una copia por desactivación, sobrevive al borrado, solo el coordinador).

**Cómo revertir** `drop trigger events_archive_scores on public.events; drop function public.events_archive_scores(); drop function public.archive_event_scores(uuid); drop table public.event_archives;` (se pierde el historial guardado).

## 0029 — La rotación entre rondas

**Qué cambia** Tablas `round_rotations` (una fila por Carrera y ronda: el coordinador avisa que ya pueden rotar) y `rotation_acks` (una fila por rotación y base: la base confirma que dejó ir a sus dos grupos), ambas en Realtime. Solo el coordinador avisa; cada pantalla lee las rotaciones de su Carrera; una base solo confirma por sí misma, una vez y mientras su Carrera está activa. `reset_event_progress` también borra las rotaciones al desactivar la Carrera (las confirmaciones se van en cascada).

**Por qué** Para cuadrar las bases a una distancia parecida, nadie se va hasta que todas terminan: el coordinador avisa y cada base confirma. Sin esta migración las pantallas siguen funcionando, sin la tarjeta de rotación, y *En vivo* avisa que falta.

**Verificación** `tests/db/round-rotations-0029.test.ts` (quién avisa, quién lee, una confirmación por base, reinicio al desactivar).

**Cómo revertir** `drop table public.rotation_acks; drop table public.round_rotations;` y volver a crear `reset_event_progress` como en la 0020.

## 0030 — Cinco preguntas con su respuesta

**Qué cambia** `base_questions.answer` (la respuesta, hasta 600 caracteres), la posición de una pregunta sube de 3 a 10 y `event_problems` exige, para activar una Carrera, que cada base tenga **al menos 5 preguntas con su respuesta** (las que no tienen respuesta no cuentan). Las respuestas se leen igual que las preguntas: solo el coordinador y la base. Las Carreras que ya están activas siguen funcionando; la regla se aplica la próxima vez que se active una.

**Por qué** El inductor necesita tener a la mano la respuesta de cada pregunta que puede hacer. Las bases de la Carrera de prueba tienen 3 preguntas sin respuesta: hay que completarlas en *Bases* antes de volver a activarla (el *seed* nuevo ya trae 5 con respuesta).

**Verificación** `tests/db/question-answers-0030.test.ts` (una Carrera completa no tiene problemas, con menos de 5 o sin respuestas no se activa y dice cuántas tiene, hasta 10 preguntas) y las pruebas de la base y de la Carrera de prueba, que ahora crean 5 preguntas con respuesta.

**Cómo revertir** `alter table public.base_questions drop column answer;`, volver a poner `check (position between 1 and 3)` (falla si hay preguntas 4 a 10) y recrear `event_problems` como en la 0019.

## 0031 — Avisos a un solo grupo

**Qué cambia** `alerts.team_id` (opcional): si está, el aviso «apúrense» es solo para los corredores de ese grupo; sin él va a los dos grupos del cruce, como antes. El grupo tiene que jugar ese cruce (`alerts_team_check`), un corredor solo lee los avisos de su cruce que son para los dos grupos o para el suyo (`alerts_read`, con el ayudante `is_runner_of_team`), `alerts_push` notifica solo a los corredores del grupo elegido y el límite de 20 s entre avisos de una base cuenta por destinatario (apurar al grupo A y enseguida al B se puede).

**Por qué** A veces uno de los dos grupos ya llegó a la base y el aviso le llega igual. La base ahora elige: a ambos o a un grupo en concreto. Sin esta migración todo sigue funcionando, pero apurar a un solo grupo falla (el aviso a los dos no).

**Verificación** `tests/db/targeted-alerts-0031.test.ts` (sin grupo llega a los dos, con grupo solo a ese, el grupo debe jugar el cruce, cada corredor lee lo suyo, el límite cuenta por destinatario).

**Cómo revertir** `alter table public.alerts drop column team_id;` y volver a crear `alerts_read`, `alerts_push` y `alerts_rate_limit` como en la 0019, y `drop function public.alerts_team_check() cascade; drop function public.is_runner_of_team(uuid);`.

## 0032 — Los estados de la Carrera y el reloj desde la rotación

**Qué cambia** `events.phase` (`disabled`, `enabled`, `started`, `finished`), `started_at` y `finished_at`. `is_active` sigue existiendo y siempre es «la fase no es `disabled`» (el trigger `events_a_sync_phase` los mantiene iguales y solo deja hacer los pasos válidos; poner `is_active = true` equivale a Iniciada, así que lo anterior sigue funcionando). `event_action(event, acción)` es la única puerta del coordinador: `enable` (valida la lista de pendientes y que no haya otra Carrera activa), `start`, `finish`, `disable` (desde Habilitada o Terminada: guarda el historial y reinicia el avance como siempre) y `reset` (solo desde Terminada: borra el avance SIN historial y deja la Carrera Habilitada). Los tres triggers que reaccionan a desactivar (`events_reset_on_deactivate`, `events_archive_stamps`, `events_archive_scores`) ahora escuchan también `phase`. Una base solo actúa (`staff_can_act`: confirmar llegada, calificar, avisar, confirmar la rotación) con la Carrera Iniciada; leer sigue igual y el coordinador corrige en cualquier estado. `check_delays()` solo corre con la Carrera Iniciada y cuenta desde el aviso de rotación de la ronda anterior (o desde que terminó el cruce, si no hubo aviso o es más tarde).

**Por qué** El coordinador quiere abrir la Carrera a las bases antes del día (Habilitada: ven todo con los botones desactivados y un tutorial), iniciar el reloj en el momento exacto, bloquear al terminar para validar, y poder repetir pruebas (Reiniciar). El reloj debe empezar cuando los grupos pueden salir, no cuando terminó su cruce. Las Carreras activas al aplicarla quedan Iniciadas.

**Verificación** `tests/db/event-phases-0032.test.ts` (transiciones y quién las hace, bloqueo de las bases por estado, reiniciar sin historial, deshabilitar con historial, reloj desde la rotación).

**Cómo revertir** Recrear `scores_base_insert`, `alerts_base_insert` (0019), `confirm_arrival` (0007), `acks_insert` (0029) y `check_delays` (0016) con `is_staff_of_match` / `e.is_active`; recrear los tres triggers con `after update of is_active`; `drop function public.event_action(uuid, text), public.staff_can_act(uuid); drop trigger events_a_sync_phase on public.events; alter table public.events drop column phase, drop column started_at, drop column finished_at;`.

## 0033 — Avisos de 15 s y nombre corto

**Qué cambia** El límite entre dos avisos de una base al mismo destinatario baja de 20 s a 15 s (`alerts_rate_limit`) y la notificación al inductor se titula «Aviso del coordi» (`alerts_push`).

**Por qué** El botón de apurar descansa 16 s en la app; con el límite de 20 s el aviso enviado justo después fallaba con «No se pudo enviar el aviso».

**Verificación** `tests/db/alert-rate-0033.test.ts`.

**Cómo revertir** Volver a crear `alerts_rate_limit` y `alerts_push` como en la 0031.

## 0034 — Sellos propios y límite de bases

**Qué cambia** Tabla `custom_seals` (nombre, mitología, color en hex y la imagen ya convertida a tinta en el bucket `photos`, carpeta `seals/`): la leen todos los usuarios con sesión y solo la escribe el coordinador. `seal_capacity()` = 15 sellos de la app + los subidos. El trigger `bases_seal_limit` impide crear una base si la carrera ya tiene tantas bases como sellos («Hay N sellos… primero hay que corregir los sellos») y `custom_seals_keep` impide borrar un sello que alguna carrera necesita.

**Por qué** Cada base lleva un sello distinto y no hay más de 15 en la app. Con más de 15 bases habría sellos repetidos: ahora se avisa y se pide subir más sellos en la pestaña *Sellos*.

**Verificación** `tests/db/custom-seals-0034.test.ts` (la base 16 se rechaza con la explicación, un sello nuevo hace espacio, no se borra el que hace falta, solo el coordinador sube sellos).

**Cómo revertir** `drop trigger bases_seal_limit on public.bases; drop trigger custom_seals_keep on public.custom_seals; drop function public.bases_seal_limit(), public.custom_seals_keep(), public.seal_capacity(); drop table public.custom_seals;`

## 0035 — El catálogo vivo de la inducción

**Qué cambia** `passports.status` (`active`, `ancestor`, `disabled`), `ancestor_at` y `disable_at`: un inductor que «cuelga el saco» pasa a ancestro, su pasaporte sigue abriendo hasta `disable_at` (por defecto 6 meses) y después queda deshabilitado (`passport_active()` en las políticas de lectura de `passports`, `passport_records` y `passport_stamps`); el coordi lo puede reactivar o deshabilitar ya. `committees` (clave, nombre, frase, tinta, activo): los seis comités de siempre, que ahora se agregan, renombran y desactivan desde el panel. `career_groups` y `careers` (Tronicas, Sistemas, Industrial, Biomec y Civil con sus carreras), `themes` (siempre existe una **global**, que no se puede borrar ni duplicar), `theme_cultures` (las culturas de cada temática) y `group_cultures` (la cultura que le toca a cada grupo de carreras en cada temática; sembrada con mitologías). Todos leen; solo el coordi escribe. El coordi de cada comité en cada semestre sigue siendo la marca `committee_lead` del registro de ese semestre (0026).

**Por qué** Para que CarreApp perdure sin tocar el código: los inductores nuevos, los comités, las carreras y las temáticas cambian con el tiempo.

**Verificación** `tests/db/inductor-admin-0035.test.ts` (ancestro vigente, vencido y deshabilitado, quién edita el catálogo, la temática global, un grupo con carreras no se borra, la cultura debe existir en la temática).

**Cómo revertir** Volver a crear las políticas de lectura de 0023, `alter table public.passports drop column status, drop column ancestor_at, drop column disable_at;` y `drop table public.group_cultures, public.theme_cultures, public.themes, public.careers, public.career_groups, public.committees;` (más `drop function public.passport_active(uuid), public.themes_keep_global() cascade;`).

## 0036 — Carreras con código, carrera de prueba y Finalizada

**Qué cambia** `events.code` (2710, 2730, 2810, 2830, 2910…: año de dos cifras + 10 primer semestre o 30 segundo; `next_event_code()` y `create_event()` los generan, el coordi no escribe el código) y `events.is_test` (UNA carrera de prueba, índice único, que no se puede eliminar ni dejar de serlo). Nuevo estado `archived` (**Finalizada**): `event_action(..., 'archive')` desde Terminada cierra la carrera y la manda al historial **conservando todos sus datos** (no reinicia el avance; sí guarda la copia legible de 0028); `'reopen'` la devuelve a Terminada. Deshabilitar sigue siendo volver a la configuración (copia + reinicio) y no se puede desde Finalizada; la carrera de prueba se puede reiniciar también desde Habilitada o Iniciada. Las carreras **no se eliminan** desde la app (trigger `events_protect_test`: solo con acceso directo a la base de datos, y nunca la de prueba). `create_event()` crea la carrera vacía con su propio semestre (término con el mismo código). La carrera que se llamaba «Carrera 2710» (con los datos de prueba) pasa a ser la **carrera de prueba** y se crea la **2710 real**, vacía. `badges`: las **insignias** (el logo de cada grupo de carreras) como catálogo global: nombre, descripción, grupo de carreras, imagen, disponible sí/no (se siembran las cinco de los grupos).

**Por qué** Cada edición semestral es una instancia independiente con su identificador consecutivo, siempre hay una carrera de prueba para probar sin riesgo, y cerrar una carrera no debe perder nada.

**Verificación** `tests/db/carreras-ciclo-0036.test.ts` (una sola carrera de prueba y la 2710 real vacía, la secuencia 2730→2810→2830→2910, la carrera nueva no hereda nada, solo el coordi crea, la de prueba no se elimina, Finalizada conserva puntajes y llegadas, reabrir, deshabilitar sigue reiniciando, reiniciar solo desde Terminada).

**Cómo revertir** Quitar el estado archived de las carreras (`update public.events set phase = 'finished' where phase = 'archived'`), recrear `events_sync_phase`, `events_reset_on_deactivate` y `event_action` como en 0032, `drop trigger events_protect_test on public.events; drop function public.events_protect_test(), public.next_event_code(), public.create_event(); drop table public.badges;` y `alter table public.events drop column code, drop column is_test;` (la carrera de prueba queda como una carrera normal).

## 0037 — Lo propio de cada carrera (Fase B)

**Qué cambia** `themes.term_id` y `template_of`: la temática de una carrera es una **copia** de una plantilla (`copy_theme_for_term`), con sus subtemáticas (`theme_cultures`) y la subtemática de cada grupo de carreras (`group_cultures`); `create_event(p_theme)` la copia al crear la carrera y la migración da su propia copia a cada semestre existente, así que editarla no toca otras carreras ni la plantilla. `event_committees`: los comités asignados a cada carrera (al crearla se asignan los activos). `events.coordinator_id`: el coordi de la carrera. `event_seals`: los sellos de cada carrera (temática, subtemática, grupo, comité y coordi) con forma, color e imagen; un elemento tiene un solo sello, dos elementos del mismo tipo no comparten diseño dentro de la carrera (`event_seals_unique_design`) y al elegir al coordi un trigger le pone el **sello dorado** (y lo mueve al cambiar de coordi). Los inductores de una carrera siguen siendo los registros del semestre de esa carrera.

**Por qué** Cada edición debe ser independiente: su temática, sus subtemáticas, sus comités, su coordi y sus sellos no se heredan.

**Verificación** `tests/db/carrera-propia-0037.test.ts` (copia de la temática por carrera y sin tocar la plantilla, plantilla inexistente, los comités asignados son de la carrera, unicidad de sellos, mismo diseño permitido en otra carrera, el sello dorado se crea y se mueve, formas y colores válidos).

**Cómo revertir** `drop table public.event_seals, public.event_committees;` `alter table public.events drop column coordinator_id;` `drop function public.events_coordinator_seal() cascade, public.event_seals_unique_design() cascade, public.copy_theme_for_term(uuid, text);` recrear `create_event()` como en 0036 y `alter table public.themes drop column term_id, drop column template_of;` (borra antes las temáticas copiadas: `delete from public.themes where term_id is not null` y vuelve a apuntar `terms.theme` a la plantilla).

## 0038 — Sellos por inducción

**Qué cambia** `custom_seals.event_id`: cada sello que se sube pertenece a UNA carrera (los que ya existían quedan en la 2710) y solo cuenta para su límite de bases (`event_seal_capacity`: los 15 de la app + los subidos para esa carrera; `bases_seal_limit` y `custom_seals_keep` la usan). `event_seals` admite el tipo `base` (el sello de cada base de la carrera: forma, color e imagen editables). La carrera de prueba recibe **sellos arbitrarios** (temática, subtemáticas, grupos, bases, comités y un coordi de prueba con su sello dorado) para probar; la siembra no falla si ya hay sellos que chocan. Los sellos de siempre (los 15 de las bases, los de los comités y los de las culturas) son los de la 2710 y se editan desde su pestaña *Sellos*.

**Por qué** Cada sello debe estar atado a una inducción y no usarse en otra; los sellos de los comités son únicos por inducción (ya lo exigía 0037). Los pasaportes usan el sello que cada carrera le dio a su subtemática y a sus comités.

**Verificación** `tests/db/sellos-induccion-0038.test.ts` (el límite cuenta solo los sellos de esa carrera, los existentes son de la 2710, sello de base único, la siembra de la prueba deja sellos únicos y se puede repetir).

**Cómo revertir** `alter table public.custom_seals drop column event_id;` recrear `bases_seal_limit` y `custom_seals_keep` como en 0034, `drop function public.event_seal_capacity(uuid);`, borrar los `event_seals` de tipo `base` y volver a poner el `check` de `kind` sin `base`.

## 0039 — Generaciones

**Qué cambia** Tabla `generations` (global y permanente, la leen todos los que han iniciado sesión y solo la edita el coordi): Champiñones, Peluches, Barbies, Minichips y Textiles, cada una con el semestre en que entró y su sello (el dibujo de siempre, hasta que se edita su forma, color e imagen). Se pueden agregar más; el nombre no se cambia (la clave es el nombre sin tildes ni espacios) y una generación con personas no se puede borrar (`generations_guard`). `passports.generation` deja de ser texto libre: cada parte («Barbies / Minichips», una persona puede haber entrado dos veces) tiene que ser una generación del catálogo y se guarda con su nombre exacto (`passports_generation_known`); lo que ya estaba guardado no se revalida y el límite sube de 30 a 80 letras.

**Por qué** Las generaciones son de siempre y de todas las inducciones: no se tiene que escribir la generación de cada persona sino elegir a cuál pertenece, y su sello (que sale en el pasaporte y en el PDF) se puede cambiar desde *Administración global → Generaciones*.

**Verificación** `tests/db/generations-0039.test.ts` (las cinco de siempre, solo el coordi las edita, forma y color van juntos, nombre inmodificable, se acepta una o dos generaciones del catálogo y se guardan con su nombre exacto, se rechaza lo que no existe, no se borra una con personas, lo anterior no se revalida).

**Cómo revertir** `drop trigger passports_generation_known on public.passports;` `drop function public.passports_generation_known();` `alter table public.passports drop constraint passports_generation_check, add constraint passports_generation_check check (generation is null or length(trim(generation)) between 1 and 30);` `drop table public.generations;` `drop function public.generations_guard(), public.generation_keys(text), public.generation_plain(text);`

## 0040 — Taller de sellos

**Qué cambia** `event_seals_valid_ref` (se dispara antes que la regla de diseño único): un sello de temática, subtemática, grupo, base, comité o coordi está ligado a una carrera (inducción) y solo puede ponerse a un elemento de ESA carrera: la temática propia de la carrera, una subtemática de esa temática, un grupo o una base suyos, un comité que participa en ella o su coordi. Lo ya guardado no se revisa. Si un grupo, una base o un comité deja de pertenecer a la carrera, su sello se borra con él (`event_seals_drop_with_element`) y se limpian los sellos huérfanos que hubiera. Los sellos de las generaciones siguen siendo globales (tabla `generations`, sin inducción).

**Por qué** Los sellos se crean en UN solo lugar (Administración global → Sellos): se elige para qué es (generación, temática, subtemática, grupo, base o comité) y, salvo las generaciones, la inducción a la que pertenece. Las secciones de cada carrera solo muestran los sellos de su sección, así que la base de datos tiene que impedir un sello ligado a una carrera equivocada.

**Verificación** `tests/db/taller-sellos-0040.test.ts` (comité de otra carrera, temática de otra carrera o la plantilla, subtemática inventada, grupo y base de otra carrera, sin carrera, coordi equivocado, solo el coordi crea sellos, el sello se va con su elemento sin tocar los demás, los sellos de generación son globales).

**Cómo revertir** `drop trigger event_seals_a_valid_ref on public.event_seals; drop trigger teams_drop_seal on public.teams; drop trigger bases_drop_seal on public.bases; drop trigger event_committees_drop_seal on public.event_committees; drop function public.event_seals_valid_ref(), public.event_seals_drop_with_element();`

## 0041 — Sin sellos de grupo

**Qué cambia** Se borran los sellos de tipo `team` de `event_seals` y el tipo deja de existir (el `check` de `kind` y la regla `event_seals_valid_ref` ya no lo admiten); `teams_drop_seal` se quita porque ya no hay sello de grupo que borrar con el grupo.

**Por qué** Cada grupo está representado por su insignia (el logo del grupo de carreras), no por un sello. Los sellos quedan para generaciones, temática, subtemáticas, bases y comités.

**Verificación** `tests/db/taller-sellos-0040.test.ts` (un sello de grupo ya no se puede crear; los de base y comité siguen siendo de su carrera y se van con su elemento) y `tests/db/sellos-induccion-0038.test.ts` (la siembra de la carrera de prueba ya no deja sellos de grupo).

**Cómo revertir** `alter table public.event_seals drop constraint event_seals_kind_check, add constraint event_seals_kind_check check (kind in ('theme', 'subtheme', 'team', 'committee', 'coordinator', 'base'));` y recrear `event_seals_valid_ref`, `event_seals_drop_with_element` y el disparador `teams_drop_seal` como en 0040 (los sellos de grupo borrados no vuelven).

## 0042 — La canción del pasaporte

**Qué cambia** `passports.song` (jsonb) con la canción que caracteriza a la persona, tal como la devuelve el buscador público de Apple Music / iTunes: `{id, title, artist, preview, cover, url}` (el audio de 30 s, la carátula y el enlace a la canción completa). El disparador `passports_song_valid` solo acepta esas llaves, un título y un artista de 1 a 150 letras y direcciones `https` de `apple.com` o `mzstatic.com` para el audio, la carátula y el enlace (así el pasaporte no puede apuntar a cualquier sitio). Nadie edita su propia fila (0025): la canción la pone el coordi. Las columnas del símbolo personal (`symbol`, `symbol_label`) **no se borran** (para no perder datos), pero la app ya no las usa.

**Por qué** A cada inductor se le preguntó qué canción sonaría cada vez que entrara a un lugar: el pasaporte la reproduce (fragmento de 30 s, con pausa y volumen) y reemplaza al símbolo.

**Verificación** `tests/db/passport-song-0042.test.ts` (el coordi la pone y la quita, nadie edita la suya ni la de otro, solo datos y direcciones de Apple, título y artista obligatorios).

**Cómo revertir** `drop trigger passports_song_valid on public.passports; drop function public.passports_song_valid(); alter table public.passports drop column song;`

## 0043 — La carrera de la persona y el ingreso por generación

**Qué cambia** `passports.career` (texto de 2 a 80 letras): la carrera universitaria de la persona (Sistemas, Civil…), una sola para toda su vida en la inducción; se pone al registrarla en Administración global → Inductores y es la que se usa cuando entra a una carrera (`passport_records.career` sigue guardando la de cada semestre). Las personas que ya existían la reciben de su participación más reciente. El disparador `passports_joined_from_generation` llena `joined_term` con el semestre de la generación (Barbies → 2630; con dos generaciones, el de la primera); una generación sin semestre (Textiles) deja el ingreso como estaba.

**Por qué** La carrera y el ingreso se ingresan una sola vez, al registrar al inductor: toda persona pertenece a una generación y de ella sale su ingreso, así no se escribe dos veces ni queda inconsistente.

**Verificación** `tests/db/passport-career-0043.test.ts` (el coordi la pone y la cambia, nadie edita la suya, nombre de 2 a 80 letras, el ingreso sigue a la generación al crear y al cambiarla, la carrera de las personas existentes sale de su última participación).

**Cómo revertir** `drop trigger passports_joined_from_generation on public.passports; drop function public.passports_joined_from_generation(); alter table public.passports drop column career;`

## 0044 — Inducciones de cada persona, deshabilitado por inducción y doble programa

**Qué cambia** `passport_records.disabled` (por defecto `false`): la persona está deshabilitada en ESA inducción (no puede estar presente); un disparador (`passport_records_clear`, que corre antes de `passport_records_validate`) la suelta de su grupo y de su base mientras esté deshabilitada. La vista `passport_inductions` (con `security_invoker`, así mandan las políticas de `passport_records`) cuenta en cuántos semestres tiene cada persona un registro que NO está deshabilitado: esa es la cantidad de inducciones que lleva, sube sola cuando entra a una nueva y no se escribe a mano. `passports.second_career` (2 a 80 letras): la otra carrera de quien hace doble programa.

**Por qué** El pasaporte muestra cuántas inducciones lleva la persona y no cuenta aquellas en las que estuvo deshabilitada; el doble programa pide una segunda carrera (y su medalla) en el perfil. La regla vive en la base de datos y no en cada pantalla.

**Verificación** `tests/db/passport-inductions-0044.test.ts` (sube con cada inducción, la deshabilitada no cuenta y vuelve a contar al habilitarla, cada quien ve la suya y el coordi las de todos, solo el coordi deshabilita, deshabilitar suelta el grupo y no deja volver a ponerlo, la otra carrera es un nombre real y nadie edita la suya). La app abre antes de aplicarla (lee estas columnas y la vista aparte) y avisa que falta.

**Cómo revertir** `drop view public.passport_inductions; drop trigger passport_records_clear on public.passport_records; drop function public.passport_records_clear_when_disabled(); alter table public.passport_records drop column disabled; alter table public.passports drop column second_career;`

## 0045 — Inducciones previas y entrada automática a cada carrera

**Qué cambia** `passports.prior_inductions` (0 a 40, por defecto 0): las inducciones que la persona ya llevaba antes de CarreApp. Un inductor nuevo empieza en 0; uno veterano se registra con 3, 4 u 8 y ese número queda fijo (solo el coordi lo cambia, nadie edita el suyo). La vista `passport_inductions` pasa a ser `prior_inductions` + los semestres con un registro no deshabilitado (la regla de la 0044 sigue igual) y ahora tiene una fila por cada persona, también para quien aún no entró a ninguna carrera. `career_culture(tema, carrera)` devuelve la subtemática que le toca a una carrera en una temática (la misma regla de la pantalla: el nombre completo o contenido busca el grupo, y el grupo su cultura; sin tildes ni mayúsculas). `enroll_active_inductors(carrera)` (solo el coordi) mete en la carrera a todo inductor ACTIVO (no ancestro ni deshabilitado) con carrera, como corredor y con la subtemática de su carrera en la temática de ESA carrera; quien ya está no se toca y devuelve cuántos entraron. `create_event()` la llama al crear la carrera.

**Por qué** Los inductores veteranos ya llevan 3, 4 o hasta 8 inducciones y el pasaporte debe mostrarlas desde el primer día, sumando una por cada carrera nueva. Y cada carrera nueva no debería empezar con todos los inductores por agregar a mano: entran solos y el coordi solo ajusta rol, comité, grupo o base.

**Verificación** `tests/db/inducciones-previas-0045.test.ts` (un inductor nuevo empieza en 0 y un veterano con su número; suma una por carrera y la deshabilitada no cuenta; el número queda fijo y solo el coordi lo cambia, entre 0 y 40; cada quien ve el suyo; crear una carrera mete como corredores a los activos con la cultura de su carrera en esa carrera; ancestros, deshabilitados, sin carrera o con una carrera sin subtemática quedan fuera; la suma manual no repite ni pisa lo que el coordi cambió; solo el coordi crea carreras y suma gente). La app abre antes de aplicarla (lee la columna aparte) y avisa que falta.

**Cómo revertir** `create or replace function public.create_event(...)` con el cuerpo de la 0037 (sin la línea `perform public.enroll_active_inductors(e);`); `drop function public.enroll_active_inductors(uuid); drop function public.career_culture(text, text);` la vista como en la 0044 (`select pr.passport_id, count(distinct pr.term_id)::int as inductions from public.passport_records pr where not pr.disabled group by pr.passport_id`) y `alter table public.passports drop column prior_inductions;`

## 0046 — La ñ en el usuario (@)

**Qué cambia** `profiles.username` y `passports.username` aceptan la ñ: de 3 a 30 caracteres entre a-z, ñ, 0-9, punto, guion y guion bajo (muñoz, niño.peña). El correo interno de acceso sigue siendo ASCII: la ñ viaja en él como «+» (`mu+oz@carreapp.test`), que ningún usuario puede llevar, así que nunca se confunde con otro. La app (`lib/username.ts`) y el servidor (`api/users.ts`, `api/account.ts`) hacen esa conversión; la base de datos guarda el usuario tal como se escribe.

**Por qué** Muchos apellidos y nombres llevan ñ (Muñoz, Peña, Niño) y el @ sugerido los escribía sin ella.

**Verificación** `tests/db/enie-0046.test.ts` (un pasaporte y un login con ñ, el @ sigue siendo único, lo que no es letra del alfabeto, número, punto, guion o guion bajo se rechaza), `tests/unit/lib.test.ts`, `tests/unit/passports.test.ts` y `tests/api/users.test.ts` (la ñ se sugiere y se conserva, viaja como «+» en el correo y vuelve al escribir ese correo, la ñ escrita como n + tilde es la misma).

**Cómo revertir** Solo si ningún usuario tiene ñ: `alter table public.profiles drop constraint profiles_username_check; alter table public.profiles add constraint profiles_username_check check (username ~ '^[a-z0-9._-]{3,30}$');` y lo mismo con `passports`.

## 0047 — El cumpleaños del pasaporte

**Qué cambia** `passports.birth_date` (fecha, opcional, entre 1900 y 2100). De ella salen el código del pasaporte (`PUJ-DDMMAAAA`, por ejemplo `PUJ-15032005`) y la edad que muestra la página de identidad; sin fecha el pasaporte conserva el número de antes. Solo el coordi la escribe (en el registro, en Editar perfil o en la columna «Cumpleaños» del Excel); nadie edita su propio pasaporte.

**Por qué** El número del pasaporte era decorativo y sin sentido; con el cumpleaños pasa a ser un código que la persona reconoce como suyo, y la edad completa la página de identidad.

**Verificación** `tests/db/cumpleanos-0047.test.ts` (la fecha se guarda y se lee, queda vacía por defecto, se rechazan fechas imposibles, cada quien lee la suya y nadie la cambia en su propio pasaporte) y `tests/unit/birthday.test.ts` (el código, la edad, las fechas que se aceptan). La app abre antes de aplicarla (lee la columna aparte) y avisa que falta.

**Cómo revertir** `alter table public.passports drop column birth_date;`

## 0048 — Cambiar el nombre de una carrera

**Qué cambia** `rename_career(carrera, nombre)` (solo el coordi): cambia el nombre en el catálogo (`careers`, que ya no admite dos iguales) y, en el mismo paso, en todos los lugares donde una persona lo guarda como texto: su carrera (`passports.career`), su otra carrera (`passports.second_career`) y la carrera de cada inducción en que participó (`passport_records.career`). El nombre debe tener de 2 a 60 letras.

**Por qué** La pantalla de Carreras y temáticas permite editar el nombre de una carrera. Los inductores la guardan por nombre, así que si solo se cambiara el catálogo quedarían con una carrera que ya no existe en la lista.

**Verificación** `tests/db/renombrar-carrera-0048.test.ts` (el nombre cambia en el catálogo, en las personas que la tienen como carrera o como otra carrera y en sus registros, sin tocar a nadie más; un nombre repetido o muy corto se rechaza y no cambia nada; solo el coordi la usa). Sin aplicarla la pantalla avisa y las demás acciones siguen funcionando.

**Cómo revertir** `drop function public.rename_career(uuid, text);` (los nombres ya cambiados se quedan como están).

## 0049 — La temática es única por carrera

**Vuelta a correr el 2026-12-08** (a mano en el SQL Editor, confirmado por el mantenedor y comprobado: `theme_template_user('mitologias')` devuelve «Carrera 2710»). Ese día se vio que en producción no existía `theme_template_user`: la 0049 no había quedado aplicada (el SQL Editor deshace todo el script si algo falla). Sin ella la app creía que todas las temáticas estaban libres, y por eso *Mitologías* salía libre aunque la Carrera 2710 ya tenía su propia copia (`c2710`, hecha de la plantilla `mitologias`).

**Qué cambia** `themes.term_id` pasa a ser único: una carrera tiene UNA sola temática propia (la copia de la plantilla elegida). `theme_template_user(plantilla)` devuelve qué carrera ya tomó una plantilla (null = libre; la carrera de prueba, que es permanente, no gasta ninguna) y `create_event()` la consulta antes de crear nada: una temática que ya usa una carrera no se puede elegir para otra («La temática X ya la usa la Carrera 2710: cada carrera tiene una temática propia. Agrega una temática nueva…»). Las carreras ya creadas no cambian, y borrar una plantilla no toca la copia de las carreras que ya la tomaron.

**Por qué** La temática pertenece a una sola inducción (cada pasaporte guarda las páginas de cada inducción en su temática): repetirla entre carreras las confundiría. Carreras y temáticas muestra cada temática como «Libre» o «En uso · Carrera 2710» y la lista para crear una carrera solo ofrece las libres.

**Verificación** `tests/db/tematica-unica-0049.test.ts` (una temática libre crea la carrera y queda tomada por ella; una ya usada no crea otra y no deja nada a medias; la carrera de prueba no gasta temáticas; una segunda copia para el mismo semestre se rechaza; borrar la plantilla no libera ni daña la copia). Los demás tests de la base crean cada carrera con su propia plantilla (`newTemplate` en `tests/db/seed.ts`). Sin aplicarla la app funciona y todas las temáticas se ven libres.

**Cómo revertir** `drop index public.themes_one_per_term; drop function public.theme_template_user(text);` y `create or replace function public.create_event(...)` con el cuerpo de la 0045.

## 0050 — Eliminar un comité

**Qué cambia** Un comité que ya tiene personas en sus pasaportes (como comité principal o como uno de los extra) NO se puede eliminar (`committees_delete_guard`): su historia se conserva y solo se puede quitar de la oferta (`active = false`). Uno sin nadie se elimina de verdad: sale del catálogo, de las carreras donde participaba (`event_committees`, y con ello sus sellos por inducción, que se sueltan solos desde la 0040) y se borran las palabras que tenía en cada inducción (`term_committees`, `committees_delete_words`).

**Por qué** Hasta ahora un comité solo podía quedar «desactivado». Los comités son globales y casi siempre los mismos seis, pero pueden cambiar o evolucionar: uno que nunca se usó debe poder desaparecer, sin dejar pasaportes con un comité que ya no existe.

**Verificación** `tests/db/eliminar-comite-0050.test.ts` (uno sin nadie se elimina con su asignación a las carreras, su sello por inducción y sus palabras; uno que alguien tiene como principal o extra se rechaza y se puede quitar de la oferta; solo el coordi elimina). Sin aplicarla, eliminar un comité lo borra sin la guarda; la pantalla ya lo bloquea cuando tiene personas.

**Cómo revertir** `drop trigger committees_delete_guard on public.committees; drop trigger committees_delete_words on public.committees; drop function public.committees_delete_guard(); drop function public.committees_delete_words();`

## 0051 — La presentación general de cada comité

**Aplicada en producción el 2026-11-28** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor).

**Qué cambia** `committees.description` (hasta 600 letras) y `committees.general_phrase` (hasta 80). Se cargan las descripciones de los seis comités (Meraki, Carrera, Conzumo, Clausura, Caos y Bienvenida) y las frases generales de los que ya la tienen: la de Meraki es la de siempre y las de Carrera, Conzumo, Clausura y Caos son propuestas que el coordi puede cambiar en Comités; la de Bienvenida queda pendiente. Solo se escribe donde está vacío, para no pisar lo que ya se haya cambiado. La frase anterior (`tagline`) es la de la temática Mitologías y sigue saliendo en sus sellos.

**Por qué** El pasaporte tiene ahora una parte general de comités (el símbolo, la frase y qué es cada uno) que es igual en todas las inducciones, aparte del sello que cada inducción le hace en su temática.

**Verificación** `tests/db/comites-descripcion-0051.test.ts` (los seis traen descripción y los cinco su frase general; la frase de la temática no se toca; solo el coordi las cambia; los límites de 600 y 80 letras). La app abre antes de aplicarla (lee estas columnas aparte y usa los textos que ya trae).

**Cómo revertir** `alter table public.committees drop column description, drop column general_phrase;`

## 0052 — El color de un comité, a libre elección (2026-11-29)

**Aplicada en producción el 2026-11-29** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla la pantalla de Comités abría y leía todo igual; solo fallaba agregar un comité nuevo, con un mensaje que lo decía.

**Qué cambia** `committees.color`: un color en hexadecimal (`#rrggbb`, con su restricción), opcional. Al agregar un comité, el coordi lo elige con el selector de color (ya no son las cinco tintas fijas). Los seis comités con logo toman su color del logo y los que ya existían siguen con su tinta (`committees.ink`, que queda como respaldo); por eso la columna nace vacía y no se toca ninguna fila.

**Por qué** Un comité nuevo no tenía por qué parecerse a una de cinco tintas: el color se ve en su tarjeta de Comités, en el aro de su inicial (no tiene logo) y en su nombre en el PDF del pasaporte.

**Verificación** `tests/db/comites-color-0052.test.ts` (los existentes no traen color; el coordi agrega y cambia el color; solo se acepta `#rrggbb`; nadie más lo cambia) y `tests/unit/comites-screen.test.ts` (sin color preseleccionado, el botón espera la elección; el color solo se acepta bien formado).

**Cómo revertir** `alter table public.committees drop column color;`

## 0053 — El logo de un comité hecho con una imagen (2026-11-29)

**Aplicada en producción el 2026-11-29** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla la app abría igual (lee esta columna aparte y cada comité conservaba su logo de siempre); solo fallaba guardar una imagen nueva, con un mensaje que lo decía.

**Qué cambia** `committees.logo_path`: la ruta (en el bucket `photos`, carpeta `committees/`) de la imagen de un comité, ya convertida en tinta (blanca sobre transparente). Es opcional y solo acepta rutas dentro de `committees/`. Los seis comités que traen su logo en `public/comites` lo conservan mientras no se suba una imagen; uno nuevo muestra un aro con su inicial.

**Por qué** En el taller de sellos hay ahora un apartado de Comités donde solo se sube la imagen: el círculo, los aros, las estrellas y el nombre ya están definidos, así todos los logos siguen la misma dinámica, y de la imagen se dibujan solos el logo dorado sobre negro (quien coordina) y el de color del comité sobre negro y sobre blanco.

**Verificación** `tests/db/comites-logo-0053.test.ts` (ninguno trae imagen; el coordi guarda y quita la ruta; solo se acepta una ruta de `committees/`; nadie más la cambia) y `tests/unit/committee-logo-maker.test.ts` (la plantilla, las tres versiones, el nombre que se ajusta, el escape, los ids que no se mezclan).

**Cómo revertir** `alter table public.committees drop column logo_path;` (las imágenes quedan en el bucket: se pueden borrar a mano de `committees/`).

## 0054 — Cambiar el nombre de una generación (2026-11-29)

**Aplicada en producción el 2026-11-29** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla, Generaciones abría y funcionaba igual; solo fallaba cambiar un nombre, con un mensaje que lo decía.

**Qué cambia** `rename_generation(clave, nombre nuevo)` (solo el coordi): cambia el nombre y la clave que sale de él en el catálogo `generations` y, en el mismo paso, el nombre que guarda cada persona que pertenece a ella (`passports.generation`, que guarda los nombres: «Barbies / Peluches»; las otras generaciones de una persona no se tocan). El sello, el semestre y el orden de la generación se conservan. El guard de 0039 sigue impidiendo un UPDATE suelto del nombre: la función lo deja pasar solo dentro de su transacción. Rechaza un nombre repetido, uno de menos de 3 o más de 20 letras y una generación que no existe.

**Por qué** El nombre se había dejado fijo porque las personas guardan la generación por su nombre. Con esta función se puede corregir sin dejar a nadie en una generación que ya no existe, como se hizo con las carreras (0048).

**Verificación** `tests/db/renombrar-generacion-0054.test.ts` (cambia el catálogo y a cada persona sin tocar sus otras generaciones; conserva el sello; un cambio solo de tildes o mayúsculas mantiene la clave; nombre repetido, corto o inexistente se rechazan sin cambiar nada; solo el coordi; el UPDATE suelto sigue rechazado; una generación con personas no se borra).

**Cómo revertir** Volver a crear `generations_guard()` como estaba en 0039 y `drop function public.rename_generation(text, text);` (los nombres ya cambiados quedan como están).

## 0055 — Una insignia por grupo de carreras, más la general (2026-11-29)

**Aplicada en producción el 2026-11-29** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla, la pantalla de Insignias abría con las insignias que ya existían y avisaba que faltaba esta migración.

**Qué cambia** Una insignia ya no se crea a mano: aparece sola cuando se crea un grupo de carreras (con su nombre, que la sigue si el grupo se renombra; la clave no cambia) y se va con él. Los grupos que ya existían sin insignia la reciben aquí. La insignia **general** (la de las carreras que no son ingenierías) existe siempre, no pertenece a ningún grupo y no se puede borrar. Un grupo tiene una sola insignia (índice único `badges_one_per_group`): si había dos, se queda la que tiene imagen (o la más antigua) y la otra queda sin grupo. Funciones nuevas: `badge_key_of`, `career_groups_badge` (triggers de `career_groups`) y `badges_guard`.

**Por qué** Las insignias son el logo de cada grupo de carreras: crearlas a mano permitía insignias sin grupo y grupos sin insignia. Con seis insignias (la general y cinco grupos) la pantalla queda en dos filas de tres, y la imagen de cada una se sube en su propia tarjeta de Insignias.

**Verificación** `tests/db/insignias-0055.test.ts` (existe la general sin grupo y cada grupo tiene exactamente una; un grupo nuevo trae la suya y un nombre que da la misma clave recibe otra; renombrar el grupo renombra la insignia; borrar el grupo se lleva la insignia y la general no se borra; un grupo no puede tener dos; solo el coordi cambia la imagen) y `tests/unit/insignias-screen.test.ts`.

**Cómo revertir** `drop trigger career_groups_badge_ins on public.career_groups; drop trigger career_groups_badge_upd on public.career_groups; drop trigger career_groups_badge_del on public.career_groups; drop trigger badges_guard on public.badges; drop index public.badges_one_per_group;` (las insignias que ya se crearon quedan donde están).

## 0056 — El color de un grupo de carreras, a libre elección (2026-11-29)

**Aplicada en producción el 2026-11-29** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla, Carreras y temáticas, Insignias y Sellos abrían igual (leen esta columna aparte); solo fallaba crear un grupo o cambiar su color, con un mensaje que lo decía.

**Qué cambia** `career_groups.color`: un color en hexadecimal (`#rrggbb`, con su restricción), opcional. El coordi lo elige con el selector de color al crear o editar un grupo, como el de los comités (0052). Un grupo sin color conserva el que tenía (el de siempre de los cinco primeros y, para los que vengan, el siguiente de la lista); por eso la columna nace vacía y no se toca ninguna fila.

**Por qué** El color de cada grupo era fijo (cinco tonos y tres de reserva): ahora lo decide la coordinación y se ve en su tarjeta de Carreras y temáticas, en la de Insignias y en su sello de Sellos.

**Verificación** `tests/db/color-del-grupo-0056.test.ts` (los existentes no traen color; el coordi crea y cambia el color; solo se acepta `#rrggbb`; nadie más lo cambia) y `tests/unit/screen-explainers.test.ts`.

**Cómo revertir** `alter table public.career_groups drop column color;`

## 0057 — Tres cierres: nombres de generación, insignia general y ruta de la imagen (2026-11-30)

**Aplicada en producción el 2026-11-30** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla todo funcionaba igual: la app ya validaba el nombre de una generación; faltaba el cierre en la base de datos.

**Qué cambia** (1) `generations.name` no puede llevar «/», «,» ni «+» (`generations_name_no_separator`): las personas guardan sus generaciones unidas por « / » y se leen partiendo por esos signos, así que un nombre con ellos partiría la generación de todos los que la tienen; `rename_generation()` lo rechaza con «El nombre de una generación no puede llevar …». (2) El guard de la insignia general (`badges_guard`) ahora también se dispara al **actualizar**: su clave no cambia y no se le pone grupo (antes solo estaba protegida contra el borrado y, cambiándole la clave, se podía borrar); su imagen sí se puede cambiar. (3) `committees.logo_path` no puede llevar «..» (`committees_logo_path_clean`).

**Por qué** Los tres salieron de la séptima ejecución del agente de pruebas, que los encontró como hallazgos menores: ninguno se podía provocar desde las pantallas, pero la base no los impedía.

**Verificación** `tests/db/qa-0052-0056.test.ts` (los nombres con signos se rechazan con y sin personas y por el catálogo; la general no se mueve ni se borra y su imagen sí cambia; una ruta con «..» se rechaza y una limpia se acepta) y las pruebas de 0054 y 0055, que siguen pasando.

**Cómo revertir** `alter table public.generations drop constraint generations_name_no_separator; alter table public.committees drop constraint committees_logo_path_clean;` y volver a crear `badges_guard()` y su trigger como en 0055 (solo `before delete`); `rename_generation()` como en 0054.

## 0058 — La carrera de prueba tiene lo suyo (2026-12-08)

**Aplicada en producción el 2026-12-08** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor), y la carrera de prueba se volvió a cargar con `seed-test-carrera.ts --yes --reset`. Antes de aplicarla la app funcionaba igual; solo que la carrera de prueba seguía usando la temática, los sellos y las fotos de la carrera real.

**Qué cambia** (1) La carrera de prueba (`events.is_test`) pasa del semestre 2710 a uno propio, **PRUEBA**, con una temática inventada que se nota que es de prueba: `carrera-de-prueba`, «Frutería (prueba)», con cuatro subtemáticas (Tropicales, Cítricas, Frutos rojos y Silvestres) y la subtemática de cada grupo de carreras. (2) Sus sellos de temática, subtemáticas y bases se borran y se crean otros con dibujos propios (`/prueba/sellos/*.svg`: blancos donde hay tinta, como pide el taller); las fotos de sus grupos y bases que eran las del campus (`/campus…`) o estaban vacías pasan a `/prueba/grupos/*.svg` y `/prueba/bases/*.svg`, que llevan la etiqueta PRUEBA. Lo que el coordi haya subido a mano no se toca. (3) Los registros de pasaporte de otro semestre que apuntaban a un grupo o una base de la carrera de prueba se sueltan (la persona sigue en su semestre). (4) La carrera de prueba no lleva inductores reales: `enroll_active_inductors()` la rechaza («La carrera de prueba no lleva inductores reales…») y el trigger `passport_records_not_test` impide que un registro de pasaporte quede en su semestre, así ningún pasaporte gana una inducción de mentira.

**Por qué** La carrera de prueba era la vieja «Carrera 2710» renombrada (0036) y seguía en el semestre 2710: reutilizaba la temática Mitologías, sus sellos, las fotos del campus y los inductores de la carrera real. Lo que se va a usar de verdad no debe gastarse en ensayos.

**Verificación** `tests/db/carrera-de-prueba.test.ts`: el semestre es PRUEBA y la temática la de prueba con sus 4 subtemáticas y ninguna carrera real comparte semestre; sus sellos y fotos son de `/prueba/` y los archivos existen; el coordi no puede sumar inductores ni crear registros en ese semestre; y corriéndola sobre una carrera de prueba aún en un semestre real, la mueve, suelta el registro que apuntaba a su grupo y deja 4 sellos de subtemática. `tests/db/tematica-unica-0049.test.ts` sigue pasando (la carrera de prueba no toma ninguna temática). Después de aplicarla, para datos frescos: `npx tsx --env-file=.env.local scripts/seed-test-carrera.ts --yes --reset`.

**Cómo revertir** `drop trigger passport_records_not_test on public.passport_records; drop function public.passport_records_not_in_test();`, `enroll_active_inductors()` como en 0045, y devolver la carrera de prueba a su semestre: `update public.events set term_id = (select id from public.terms where name = '2710') where is_test;` (sus sellos y fotos de `/prueba/` pueden quedarse o borrarse con `delete from public.event_seals where event_id = (select id from public.events where is_test) and image_path like '/prueba/%';`).

## 0059 — Cinco subtemáticas en la temática de prueba (2026-12-08)

**Aplicada en producción el 2026-12-08** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Antes de aplicarla la app funcionaba igual; solo que la carrera de prueba tenía cuatro subtemáticas y un grupo de carreras repetía una.

**Qué cambia** La temática «Frutería (prueba)» (`carrera-de-prueba`) suma la quinta subtemática, **Andinas** (uchuva, lulo, curuba; tinta 5), con su sello propio en la carrera de prueba (arco verde, `/prueba/sellos/andinas.svg`), y `group_cultures` le da a cada grupo de carreras una subtemática distinta, en el orden de los grupos (Tronicas → Tropicales, Sistemas → Cítricas, Industrial → Frutos rojos, Biomec → Silvestres, Civil → Andinas).

**Por qué** Una temática tiene tantas subtemáticas como grupos de carreras: cada grupo lleva la suya. La 0058 le dio cuatro y un grupo repetía.

**Verificación** `tests/db/carrera-de-prueba.test.ts`: hay tantas subtemáticas como grupos de carreras, cada grupo tiene una distinta, la carrera de prueba tiene un sello por subtemática y sus dibujos existen; correr 0058 y 0059 otra vez deja lo mismo.

**Cómo revertir** `delete from public.event_seals where kind = 'subtheme' and ref = 'andinas' and event_id = (select id from public.events where is_test); delete from public.theme_cultures where theme_key = 'carrera-de-prueba' and key = 'andinas';` (los grupos que la tenían quedan sin subtemática en esa temática: volver a repartir como en 0058).

## 0060 — Los sellos de las bases: hasta 15 por carrera, y el coordi elige el de cada base (2026-12-08)

**Aplicada en producción el 2026-12-08** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). La app la necesita para elegir el sello de cada base; sin ella las pantallas repartían los sellos como antes y el paso Bases mostraba los sellos de solo lectura.

**Qué cambia**
- **El juego de sellos de una carrera** (`event_seal_pool(evento)`): los 15 de la app si su temática es Mitologías (`event_uses_app_seals`, como `usesMythology()` del cliente), y los subidos para ella (`custom_seals`). **Nunca más de 15**: con 15, subir otro se rechaza (`custom_seals_cap`), y un sello se sube siempre para una carrera.
- **`bases.seal_key`**: el sello que imprime cada base (la clave de uno de los 15 o el id de un sello subido), distinto en cada base de la carrera (índice `bases_seal_unique`). Una base nueva toma el primer sello libre; un sello que se sube va a la primera base sin sello (`custom_seals_give`); el coordi lo cambia con **`set_base_seal(base, sello)`** (si otra base lo tenía, intercambian; `null` = el genérico). Solo el coordi lo cambia (`bases_seal`) y solo a un sello de esa carrera.
- **Sin sello, una base imprime uno genérico con su nombre**: se quita el tope de bases por sellos de la 0034 (`bases_seal_limit`).
- **Un sello que usa una base no se borra** (`custom_seals_keep`, nombra la base): primero se le elige otro.
- **Editar uno de los 15 de la app para una carrera** es un `event_seals` de tipo **`seal`** (ref = la clave del sello, uno por sello y carrera; `event_seals_valid_ref` solo lo acepta en una carrera de Mitologías). Lo que estaba editado por base (tipo `base`) pasa al sello que usa esa base; en una carrera de otra temática, una imagen editada pasa a ser un sello subido de esa carrera (así la carrera de prueba conserva sus cuatro dibujos).
- **Nada cambia a la vista:** cada base queda con el sello que ya mostraba (el i-ésimo por id, como lo repartían las pantallas).

**Por qué** El coordi quiere ver primero los 15 sellos de las bases, saber cuántos hay cargados y cuántos usan las bases, y elegir cuáles se usan: si al final la carrera queda con 11 bases, decide qué 4 sobran. Antes el sello salía de la posición de la base y no se podía elegir.

**Verificación** `tests/db/sellos-bases-0060.test.ts`: en una carrera de Mitologías cada base nueva toma el siguiente de los 15 y la 16.ª queda con el genérico; no se sube un 16.º sello; en otra temática las bases esperan sin sello y cada sello subido va a una; `set_base_seal` cambia e intercambia y rechaza un sello ajeno o a un inductor; un sello en uso no se borra; los 15 de la app se editan una vez por carrera y solo en Mitologías; correrla sobre los datos viejos deja cada base con su sello y las ediciones donde corresponden. `custom-seals-0034`, `sellos-induccion-0038` y `carrera-de-prueba` cambian a las reglas nuevas.

**Cómo revertir** `drop trigger if exists bases_seal on public.bases; drop trigger if exists custom_seals_cap on public.custom_seals; drop trigger if exists custom_seals_give on public.custom_seals; drop function if exists public.set_base_seal(uuid, text); drop index if exists public.bases_seal_unique; alter table public.bases drop column if exists seal_key;` y volver a crear `bases_seal_limit` de la 0034 (las ediciones de tipo `seal` se pueden borrar con `delete from public.event_seals where kind = 'seal'`).

## 0061 — Un sello subido lleva una subtemática de su carrera (2026-12-08)

**Aplicada en producción el 2026-12-08** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Sin ella, subir un sello con una subtemática que no sea de Mitologías (por ejemplo *Tropicales* en la carrera de prueba) fallaba con el check viejo.

**Qué cambia**
- Se quita el check `custom_seals_culture_check` de la 0034 (solo egipcia, nórdica, griega, mexicana, china u otra).
- Nuevo trigger `custom_seals_culture` (antes de insertar o cambiar `culture` o `event_id`): la `culture` de un sello subido es la clave de una subtemática de la temática de SU carrera (`theme_cultures` de `themes.term_id = events.term_id`) u `otra` (ninguna; vacío pasa a `otra`). Cualquier otra se rechaza con «La subtemática de un sello tiene que ser una de la temática de su carrera (o ninguna).».
- Los sellos que ya existen no se tocan.

**Por qué** Al subir un sello en la carrera de prueba (temática Frutería) el formulario ofrecía las culturas de Mitologías. Ahora ofrece las subtemáticas de la carrera, y la base de datos lo exige.

**Verificación** `tests/db/sellos-subtematica-0061.test.ts`: en la carrera de prueba un sello toma una de sus subtemáticas, `otra` o nada; una cultura de Mitologías (`nordica`) o una inventada se rechazan, también al cambiarla después.

**Cómo revertir** `drop trigger if exists custom_seals_culture on public.custom_seals; drop function if exists public.custom_seals_culture();` y, si todos los sellos tienen una cultura de las seis viejas, `alter table public.custom_seals add constraint custom_seals_culture_check check (culture in ('egipcia', 'nordica', 'griega', 'mexicana', 'china', 'otra'));`.

## 0062 — El coordi de la carrera es quien coordina el comité Carrera (2026-12-09)

**Aplicada en producción el 2026-12-09** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Sin ella, la pantalla Coordis y comités mostraría como coordi a quien coordina el comité Carrera, pero el sello dorado y la columna `events.coordinator_id` no se pondrían solos.

**Qué cambia**
- Nueva función `sync_event_coordinator(term)`: el coordi de la carrera de ese semestre (`events.coordinator_id`) pasa a ser quien coordina el comité `carrera` (como comité principal con `committee_lead`, o dentro de `extra_leads`), sin contar a los deshabilitados. Si coordinan varias personas se queda la que ya era (o, si no, la que entró primero); si nadie, queda vacío. Quien pasa a ser el coordi toma el papel `coordinator` (sin grupo ni base), como antes hacía la pantalla.
- Nuevo trigger `passport_records_sync_coordinator` (después de insertar, borrar o cambiar `term_id`, `committee`, `committee_lead`, `extra_committees`, `extra_leads` o `disabled` de un registro): llama a la función. El sello dorado sigue saliendo del trigger de la 0037 al cambiar la columna.
- Se ponen al día las carreras que ya existen, solo donde el comité Carrera ya tiene coordi (no se borra ningún coordi elegido a mano).

**Por qué** El coordi de la carrera se elegía aparte y no tenía relación con el comité Carrera: la pantalla lo mostraba vacío aunque el comité ya tuviera su coordi. Ahora quien coordina se dice en un solo lugar (Inductores de la carrera) y todo lo demás se deriva.

**Verificación** `tests/db/coordi-de-la-carrera-0062.test.ts`: nadie coordina Carrera → sin coordi (otro comité no cuenta); marcar «Coordina el comité» lo vuelve coordi con el sello dorado y el papel `coordinator`; también como comité extra; con dos, se queda el primero y al quitarlo pasa al otro, y sin ninguno se vacía junto con el sello; deshabilitar o sacar a la persona lo quita y otra carrera no se toca.

**Cómo revertir** `drop trigger if exists passport_records_sync_coordinator on public.passport_records; drop function if exists public.passport_records_sync_coordinator(); drop function if exists public.sync_event_coordinator(uuid);` (el coordi que ya quedó puesto se queda tal cual).

## 0063 — Grupos de tres, quién corre y la subtemática de cada inductor (2026-12-10)

**Aplicada en producción el 2026-12-10** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Sin ella la app funcionaría, pero la base rechazaría la tercera persona de un grupo, quien dejara de ser coordi de la carrera se quedaría sin correr y cambiar la subtemática de un grupo de carreras en Temática no actualizaría a los inductores.

**Qué cambia**
- `validate_passport_record`: un grupo admite hasta **tres** personas (antes dos).
- `sync_event_coordinator`: quien deja de ser el coordi de la carrera vuelve a ser corredor (`role = 'runner'`); también se corrige a quienes ya habían quedado como «coordinator» sin serlo.
- Nuevas `sync_record_cultures(tema)` y los triggers `group_cultures_sync_records` (al cambiar qué subtemática toca a un grupo de carreras) y `careers_sync_records` (al mover una carrera de grupo): actualizan `passport_records.culture` en las carreras que todavía no terminan. Una carrera sin regla conserva la que tenía. Se ponen al día las carreras en preparación.

**Por qué** Hay grupos de una o de tres personas; la única persona que no corre es el coordi de la carrera; y la subtemática ya no se elige persona por persona en Inductores, así que debe seguir sola a Temática.

**Verificación** `tests/db/inductores-0063.test.ts` (tres sí, cuatro no; quien deja de coordinar Carrera vuelve a correr y coordinar otro comité no lo detiene; la subtemática sigue a Temática) y `tests/db/passports-0023.test.ts`.

**Cómo revertir** `drop trigger if exists group_cultures_sync_records on public.group_cultures; drop trigger if exists careers_sync_records on public.careers; drop function if exists public.group_cultures_sync_records(); drop function if exists public.careers_sync_records(); drop function if exists public.sync_record_cultures(text);` y volver a ejecutar `validate_passport_record` (0023) y `sync_event_coordinator` (0062).

## Plantilla para nuevos registros

```
## 000X — Título (AAAA-MM-DD)
**Qué cambia** …
**Por qué** …
**Verificación** …
**Cómo revertir** …
```

## 0064 — Las palabras del pasaporte, con firma (2026-12-10)

**Aplicada en producción el 2026-12-10** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Sin ella el paso 8 avisaría que falta y los pasaportes mostrarían las palabras de antes, sin firma.

**Qué cambia**
- Tabla `passport_words`: un texto por inducción, tipo (`coordis`, `committee`, `to_lead`, `to_neos`, `from_neos`) y comité, con su autor (`author_id`, `author_name`) y su firma (`signature`: un trazo SVG o una imagen PNG).
- `can_read_words()` y RLS: `to_lead` solo lo lee quien coordina ese comité, `from_neos` quienes están en Bienvenida, `to_neos` los neoinductores (ingresaron a inducción en ese semestre); el coordinador lee y escribe todo.
- Copia lo escrito en `terms.welcome` y `term_committees`, que se quedan y dejan de usarse.

**Por qué** El coordinador pidió las cartas entre coordis, comités y neoinductores, y que cada una lleve la firma de la persona que la escribió.

**Verificación** `tests/db/palabras-0064.test.ts` (copia lo anterior, solo escribe el coordinador, cada quien lee lo suyo, no entra un texto ni una firma mal formados).

**Cómo revertir** `drop table public.passport_words; drop function public.can_read_words(uuid, text, text);` (las palabras anteriores siguen en `terms.welcome` y `term_committees`).

## 0065 — Una carta por cada coordi y su grupo de carreras (2026-12-10)

**Aplicada en producción el 2026-12-10** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Sin ella el paso 8 avisaría que falta y no dejaría escribir; los pasaportes mostrarían lo que ya había.

**Qué cambia**
- `passport_words.coordi_id`: de qué coordi es cada carta. Un comité con dos coordis tiene una de cada uno, y el comité le escribe a cada uno.
- Tipos nuevos `to_group` (coordi → los de su grupo de carreras) y `from_group` (el grupo → su coordi). El grupo sale de la carrera de cada quien (y su doble programa) con `career_groups_of()`.
- La carta general (`coordis`) la firman todos: un trigger escribe sus nombres en `author_name` (y los actualiza si cambian los coordis) y no guarda firma; la app dibuja una genérica.
- `can_read_words()` recibe el coordi: `to_lead` y `from_group` solo los lee ese coordi; `to_group`, los de su grupo de carreras.
- Lo ya escrito queda a nombre de quien lo firmó o de quien coordina el comité.

**Por qué** Hay comités con dos coordis, cada coordi se escribe con su grupo de carreras y el mensaje general es de todos.

**Verificación** `tests/db/palabras-0065.test.ts` (dos coordis, cada quien lee lo suyo, el grupo de carreras, la firma de todos).

**Cómo revertir** borrar las cartas `to_group` / `from_group`, quitar los triggers `passport_words_sign`, `passport_records_resign` y `passports_resign`, volver a las restricciones y a `can_read_words(uuid, text, text)` de 0064 y `alter table public.passport_words drop column coordi_id;`

## 0066 — Las cartas se firman con el apodo (2026-12-10)

**Qué cambia.** La firma deja de ser una foto subida: la app escribe en cursiva el apodo de quien firma. La base de datos guarda ese apodo en `passport_words.author_name` (el nombre solo si no tiene apodo) y lo actualiza cuando cambia. En las cartas de los grupos de carreras cada persona cuenta solo en el de su carrera: el doble programa ya no la mete en un segundo grupo. La columna `signature` se queda como está y deja de usarse.

**Por qué.** Lo pidió el coordinador: una firma bonita sin subir fotos, y solo los grupos de carreras que existen, sin juntarlos.

**Verificación.** `select author_name from passport_words limit 5;` muestra apodos. `tests/db/palabras-0065.test.ts`.

**Aplicada en producción el 2026-12-10** (a mano en el SQL Editor de Supabase, confirmado por el mantenedor). Sin ella la carta general seguiría firmada con los nombres completos y quien tiene doble programa también leería las cartas del grupo de su segunda carrera.

**Cómo revertir.** Volver a correr de 0065 las funciones `coordi_names`, `passport_words_sign`, `passport_words_resign`, `career_groups_of` y el trigger `passports_resign`; `drop function public.passport_nick(uuid);`.

## 0067 — Rondas de descanso (2026-12-11)

**Qué cambia.** La carrera guarda en `events.rest_rounds` los números de las rondas de descanso. En una de esas rondas solo se puede calificar la pregunta (ni la base ni el coordinador pueden poner barra o minijuego) y el cruce queda terminado con ese punto. Una ronda que ya tiene puntos no puede cambiar de descanso a normal ni al revés.

**Por qué.** La Carrera es pesada físicamente: el coordinador pone rondas en las que en todas las bases solo se hace la pregunta y se descansa.

**Verificación.** `select name, rest_rounds from events;` muestra `{}` en todas. `tests/db/rondas-de-descanso-0067.test.ts`.

**Aplicada en producción** (comprobado el 2026-12-11: `events.rest_rounds` ya existe). Sin ella la app funcionaría igual que antes y la pantalla de Cruces avisaría que falta para marcar descansos.

**Cómo revertir.** Volver a correr `validate_score` de 0022 y `after_score_change` de 0019; `drop trigger events_rest_rounds_guard on public.events; drop function public.rest_rounds_guard(); alter table public.events drop column rest_rounds;`.

## 0068 — Iniciar exige cruces (2026-12-11)

**Qué cambia.** `event_action('start')` rechaza iniciar una carrera que no tiene ningún cruce: «Arma los cruces antes de iniciar la carrera». Habilitar sigue igual (el cronograma se arma después de las cuentas). El resto de `event_action` es el de la 0036.

**Por qué.** La base de datos dejaba iniciar sin cronograma y la pantalla solo avisaba; las bases quedaban sin nada que jugar con el reloj corriendo.

**Verificación.** `select pg_get_functiondef('public.event_action(uuid,text)'::regprocedure);` contiene `Arma los cruces antes de iniciar`. `tests/db/iniciar-exige-cruces-0068.test.ts`.

**Aplicada en producción** (2026-12-11). Sin ella la app funcionaría igual que antes, pero la base de datos no rechazaría iniciar sin cruces (el botón Iniciar sí se apaga en pantalla).

**Cómo revertir.** Volver a correr `event_action` de la 0036.

## 0069 — Centro de avisos (2026-12-11)

**Qué cambia.** `alerts.match_id` deja de ser obligatorio y el aviso gana un destinatario, `alerts.audience`: `match` (el de siempre), `all_teams` (los corredores de todos los grupos), `all_bases` (los inductores de todas las bases), `team` (un grupo, `team_id`) o `base` (una base, `base_id`); una restricción (`alerts_audience_shape`) fija qué campos lleva cada uno. `alerts.recipients` guarda a cuántas personas se envió. Nueva tabla `alert_acks` («Entendido»: una fila por aviso y persona; cada quien lee y escribe solo la suya, el coordi lee todas; entra en Realtime). `alerts_read` lee según el destinatario (helpers `is_runner_in_event` / `is_staff_in_event`), `alerts_base_insert` exige `audience = 'match'` (una base nunca habla a todos), `alerts_team_check` valida que el grupo o la base sean de la carrera y `alerts_push` arma los destinatarios de cada tipo (título «Aviso del coordi»; el de demora de un cruce sigue siendo «Aviso: ¡apúrense!»).

**Por qué.** El coordi solo podía avisar atando el aviso a un cruce: no podía decir «receso de 5 minutos» a todas las bases ni escribirle a un grupo suelto, y no sabía si el mensaje se había leído.

**Verificación.** `select audience, count(*) from public.alerts group by 1;` (los existentes quedan en `match`) y `select count(*) from public.alert_acks;`. `tests/db/centro-de-avisos-0069.test.ts`.

**Aplicada en producción:** sí, el 2026-12-11 (la aplicó el mantenedor a mano en el SQL Editor).

**Cómo revertir.** Borrar los avisos con `audience <> 'match'`, `drop table public.alert_acks`, quitar las columnas `audience`, `base_id` y `recipients`, volver a poner `match_id` como `not null` y correr de nuevo `alerts_read`, `alerts_base_insert`, `alerts_team_check` y `alerts_push` de la 0031/0033.

## 0070 — Tope de recordatorios de demora (2026-12-11)

**Qué cambia.** `check_delays()` ya no repite el aviso «Llevas X min en el traslado» en cada corrida (cada 30 s) sin fin: cada grupo atrasado lo recibe al pasarse del tiempo y se le recuerda cada 2 minutos, como máximo 4 veces en total (a los 0, 2, 4 y 6 minutos de retraso); después el teléfono calla. Una tabla nueva, `delay_reminders` (cruce, grupo, cuántos se enviaron, cuándo), lo recuerda; sin políticas de lectura (solo la función la toca). `check_delays()` la limpia sola: borra lo que ya no aplica (el cruce ya no está pendiente, hay llegada confirmada o la carrera no está iniciada, por ejemplo tras un reinicio). La regla de quién está atrasado es la misma de siempre y de `lateTeams()`.

**Por qué.** Si un grupo no se presentaba, la base no podía confirmar la llegada y el grupo que SÍ llegó recibía el aviso (y el sonido) sin parar hasta que el coordi anulaba el cruce. Ahora el coordi ve el caso en la campana de «bases sin confirmar» y decide.

**Verificación.** `select match_id, team_id, sent, last_at from public.delay_reminders;` mientras hay grupos atrasados. `tests/db/edge.test.ts` (tope y reinicio), `tests/db/alerts.test.ts`, `tests/db/delays-paridad-22.test.ts`.

**Aplicada en producción:** sí, el 2026-12-11 (la aplicó el mantenedor a mano en el SQL Editor). Sin ella todo funcionaba como antes (los recordatorios sin tope).

**Cómo revertir.** Volver a correr `check_delays()` de la 0032 y `drop table public.delay_reminders`.

## 0071 — Con quién estás en la base (2026-12-11)

**Qué cambia.** `my_passport_context()` devuelve en `partners` los otros inductores del mismo grupo (como antes) y también los de la misma base. Mismas columnas y mismo permiso.

**Por qué.** La página «Tu grupo / Tu base» del pasaporte muestra con quién corres o con quién estás en la base. Para una base no había de dónde sacar los nombres.

**Verificación.** `tests/db/passports-0023.test.ts` (compañeros de grupo y de base) y, a mano, `select * from public.my_passport_context();` iniciando sesión como un inductor de base. Si no se aplica, el pasaporte funciona igual y dice «Nadie más contigo en esta base todavía».

**Aplicada en producción:** sí, el 2026-12-12 (la aplicó el mantenedor a mano en el SQL Editor).

**Cómo revertir.** Volver a correr la definición de `my_passport_context()` de la 0025.

## 0072 — La gente del pasaporte (2026-12-12)

**Qué cambia.** Función nueva `my_passport_people()`: para la persona que inició sesión devuelve, con nombre, apodo y foto, a quien comparte su grupo o su base en cada inducción (`partner`), a quien está en cada uno de sus comités de esa inducción y si lo coordina (`committee`) y a quien es de su misma generación (`generation`; una generación doble comparte con cualquiera de sus dos). Deja fuera a quien está deshabilitado en esa inducción y a quien ya no tiene el pasaporte activo.

**Por qué.** El pasaporte enseña a la pareja del grupo con su foto, al coordi de cada comité con sus compañeros y, en la hoja de la generación, a quienes son de ella. `my_passport_context()` solo daba los nombres del grupo o de la base.

**Seguridad.** Solo devuelve filas de los propios registros de quien llama y solo nombre, apodo y foto: ninguna tabla se abre y quien no tiene pasaporte (el coordinador de la app) recibe una lista vacía.

**Verificación.** `tests/db/passports-0023.test.ts` («the people of the passport»). A mano: `select * from public.my_passport_people();` iniciando sesión como un inductor. Si no se aplica, el pasaporte sigue abriendo: la pareja se ve con iniciales y las hojas de comité y generación no traen gente.

**Aplicada en producción:** sí, el 2026-12-12 (la aplicó el mantenedor a mano en el SQL Editor).

**Cómo revertir.** `drop function public.my_passport_people();`

## 0073 — El texto de la insignia (2026-12-23)

**Qué cambia.** Columna nueva `badges.passport_text` (texto, hasta 1500 caracteres, vacía por defecto). Es el texto que el pasaporte enseña bajo la medalla de cada insignia (la de cada grupo de carreras y la general). Vacío = el texto que la app trae. Ninguna política nueva: `badges_read` (todos los que iniciaron sesión leen) y `badges_admin` (solo el coordinador escribe) de la 0036 ya cubren la columna.

**Por qué.** El coordinador quiere escribir él mismo lo que dice cada insignia (Insignias → «Editar texto»). La Cruz San Pedro Claver, que antes se repetía en cada insignia, ahora tiene su propia hoja en el pasaporte, una sola vez, con el texto de la app.

**Verificación.** `tests/db/texto-de-insignia-0073.test.ts` (nace vacía, la escribe y la borra el coordinador, la lee cualquiera, nadie más la cambia, tope de 1500). A mano: `select key, passport_text from public.badges;`. Si no se aplica, el pasaporte sigue con los textos de la app y «Editar texto» avisa que falta la migración.

**Aplicada en producción:** sí, el 2026-12-23 (la aplicó el mantenedor a mano en el SQL Editor).

**Cómo revertir.** `alter table public.badges drop constraint badges_passport_text_len; alter table public.badges drop column passport_text;`

## 0074 — La carrera de la gente del pasaporte (2026-12-24)

**Qué cambia.** `my_passport_people()` (0072) devuelve dos columnas más: `career` y `second_career`. La carrera sale de la ficha de la persona y, si no la tiene, de su registro de esa inducción. Sigue dando solo a la gente con la que uno comparte grupo, base, comité o generación; ninguna política cambia y no se abre ninguna tabla. Como cambian las columnas, la función se borra y se crea de nuevo (con los mismos permisos).

**Por qué.** Al tocar a alguien en el pasaporte se ve su foto en grande y qué estudia.

**Verificación.** `tests/db/passports-0023.test.ts` («the people of the passport»: la carrera propia, la del doble programa, la del registro cuando no hay otra, y ni una columna más). A mano: `select proname, pg_get_function_result(oid) from pg_proc where proname = 'my_passport_people';`. Si no se aplica, la ventana de cada persona muestra su foto y su nombre, sin la carrera.

**Aplicada en producción:** sí, el 2026-12-24 (la aplicó el mantenedor a mano en el SQL Editor; comprobado que la función ya devuelve `career` y `second_career`).

**Cómo revertir.** `drop function public.my_passport_people();` y volver a correr `0072_gente_del_pasaporte.sql`.

## 0075 — Cartas largas (2026-12-31)

**Qué cambia.** El tope de `passport_words.message` sube de 700 a 3000 caracteres. Nada de lo escrito se toca y los permisos quedan igual.

**Por qué.** La gente escribe mucho. En el pasaporte la carta va en un sobre cerrado y se lee a pantalla completa; en el PDF ocupa las hojas que necesite.

**Verificación.** `tests/db/cartas-largas-0075.test.ts` (entra una carta de 3000, no una de 3001 ni una vacía). A mano: `select pg_get_constraintdef(oid) from pg_constraint where conname = 'passport_words_message_check';` debe decir 3000. Si no se aplica, la app sigue funcionando: solo falla al guardar un texto de más de 700 caracteres, y lo dice.

**Aplicada en producción:** sí, el 2026-12-31 (la aplicó el mantenedor a mano en el SQL Editor).

**Cómo revertir.** Solo si ningún texto pasa de 700: `alter table public.passport_words drop constraint passport_words_message_check; alter table public.passport_words add constraint passport_words_message_check check (length(trim(message)) between 1 and 700);`

## 0076 — La carta a tu yo del futuro (2026-12-31)

**Qué cambia.** Tabla nueva `future_letters` (una carta por persona y por inducción que la abre, hasta 3000 caracteres) sin ninguna política: nadie la lee ni la escribe directamente. Dos funciones para quien tiene pasaporte: `write_future_letter(texto)` (escribe la de la siguiente inducción, o la reemplaza mientras siga sellada) y `my_future_letters()` (devuelve las propias; el texto solo de las ya abiertas). Una carta se abre cuando empieza la carrera con ese código (o una posterior) y se queda abierta.

**Por qué.** La hoja «Próxima parada» del pasaporte: un pase secreto donde lo único que sube a bordo es la carta. Ni el coordi puede leerla antes (desde la app; quien administra la base con SQL sí podría).

**Verificación.** `tests/db/carta-al-futuro-0076.test.ts`. A mano: `select to_regclass('public.future_letters');` debe devolver el nombre. Si no se aplica, la app sigue funcionando: el pase sale sin el botón de escribir.

**Aplicada en producción:** sí, el 2026-12-31 (la aplicó el mantenedor a mano en el SQL Editor; comprobado desde fuera: la función y la tabla existen y están cerradas sin sesión).

**Cómo revertir.** `drop function public.my_future_letters(); drop function public.write_future_letter(text); drop function public.next_letter_code(); drop table public.future_letters;` (borra las cartas escritas).

## 0077 — La llegada en el pasaporte (2026-12-31)

**Qué cambia.** Tabla nueva `passport_results` (por registro del pasaporte: puesto del grupo, cuántos grupos había, cada encuentro con rival, base y si se ganó, perdió o empató; para quien no corrió con un grupo, el podio). Se llena sola cuando una Carrera pasa a **Finalizada**, o cuando se deshabilita estando Terminada (antes de que se reinicien los puntajes), y se borra si se reabre o se vuelve a iniciar. Nadie la lee directamente: cada quien recibe lo suyo con `my_passport_results()`. Al aplicarla guarda también las carreras que ya estén finalizadas.

**Por qué.** La hoja de cierre del pasaporte muestra en qué puesto quedó el grupo y cómo le fue, en vez de contar compañeros y comités.

**Privacidad.** Hasta ahora el teléfono nunca sabía puntos de otros grupos. Con esto, **después de finalizada**, cada quien ve el puesto de su grupo y contra quién ganó o perdió; quien no tuvo grupo ve el podio. Los puntos no salen.

**Verificación.** `tests/db/resultado-en-el-pasaporte-0077.test.ts`. A mano: `select to_regclass('public.passport_results');` debe devolver el nombre. Si no se aplica, la app sigue funcionando: la hoja de cierre dice «Resultados por anunciar».

**Aplicada en producción:** sí, el 2026-12-31 (la aplicó el mantenedor a mano en el SQL Editor; comprobado desde fuera: la función y la tabla existen y están cerradas sin sesión).

**Cómo revertir.** `drop trigger events_archive_results on public.events; drop function public.events_archive_results(); drop function public.my_passport_results(); drop function public.save_passport_results(uuid); drop table public.passport_results;`

## 0078 — Quién escribe y quién lee cada carta (2027-01-01)

**Qué cambia.**

- `my_passport_people()` devuelve además, de clase `career`, quien coordina la carrera de quien inició sesión: alguien de su mismo grupo de carreras que coordina un comité **distinto** del de los neoinductores (Chalecómite). Las columnas y lo que ya devolvía no cambian.
- La carta de los neoinductores (`from_neos`) ahora va a **una persona** del Chalecómite (`coordi_id` = quien la recibe), una para cada una, y solo esa persona la lee. La base ya no acepta una sin destinatario.
- La carta a un comité la leen solo las personas de ese comité (antes la base la daba a cualquier pasaporte, aunque la app no la mostraba).

**Por qué.** El sobre de la carta de carrera no aparecía hasta que alguien escribía, y parecía que faltaba; y cada carta debe llegar solo a quien va.

**Privacidad.** De quien coordina tu carrera sale lo mismo que ya salía de un compañero: nombre, apodo, foto y carrera.

**Verificación.** `tests/db/coordi-de-la-carrera-0078.test.ts` y `tests/db/palabras-0064.test.ts`. A mano: `select prosrc like '%''career''::text%' from pg_proc where proname = 'my_passport_people';` debe dar `true`, y `select prosrc like '%from_neos'' then p_coordi%' from pg_proc where proname = 'can_read_words';` también. Si no se aplica, la app sigue funcionando: el sobre de carrera aparece solo cuando la carta ya está escrita, y guardar una carta de neoinductores falla.

**Aplicada en producción:** sí, el 2027-01-01 (la aplicó el mantenedor a mano en el SQL Editor; comprobado desde fuera con una lectura: `can_read_words` ya aplica la regla nueva).

**Cómo revertir.** Volver a ejecutar `supabase/migrations/0074_carrera_de_la_gente.sql`; y de `0065_cartas_por_coordi.sql`, la restricción `passport_words_coordi_check` y la función `can_read_words`.

## 0079 — Los hitos que salen de la Carrera (2027-01-01)

**Qué cambia.** `passport_results` gana la columna `awards` y, al guardarse la llegada (cuando la Carrera se finaliza), se anota lo que cada persona se ganó:

- `barra`, `pregunta`, `minijuego`: su grupo fue el que más ganó de esa prueba; si hay empate, todos los empatados.
- `sweep`: su grupo ganó algún cruce 3 a 0.
- `punctual`: todos sus traslados entre bases (al menos dos) empezaron a tiempo, con el mismo reloj de las alertas de retraso.
- `judge`: quien atendió una base: ningún punto de sus cruces tuvo que corregirse ni borrarse.

`my_passport_results()` devuelve además `awards`. Al aplicarla vuelve a guardar las carreras ya finalizadas.

**Por qué.** Seis de los 38 hitos del pasaporte necesitan datos que el teléfono no puede ver (los puntos de otros grupos).

**Límite.** La app guarda una sola hora de llegada por cruce (cuando están los dos grupos), así que en `punctual` un rival que llega tarde también hace tarde el cruce.

**Verificación.** `tests/db/hitos-de-la-carrera-0079.test.ts` y `tests/db/resultado-en-el-pasaporte-0077.test.ts`. A mano: `select column_name from information_schema.columns where table_name = 'passport_results' and column_name = 'awards';` debe devolver una fila. Si no se aplica, la app sigue funcionando: esos seis hitos quedan por ganar.

**Aplicada en producción:** sí, el 2027-01-01 (la aplicó el mantenedor a mano en el SQL Editor; comprobado desde fuera con una lectura: la columna `awards` existe y la tabla sigue cerrada sin sesión).

**Cómo revertir.** Volver a ejecutar las funciones `save_passport_results` y `my_passport_results` de `0077_resultado_en_el_pasaporte.sql` y `alter table public.passport_results drop column awards;`

## 0080 — La carta de los inductores a los coordis (2027-01-02)

**Qué cambia.** `passport_words` acepta un tipo nuevo, `from_inductors`: una carta por inducción, sin comité ni coordi (`committee` y `coordi_id` vacíos). `can_read_words` la entrega solo a quien coordina un comité en esa inducción y no está deshabilitado; ni quien la firma la lee desde su pasaporte. La firma es el apodo de quien la escribe, como en las demás.

**Por qué.** Los coordis les escriben a todos los inductores, y los inductores les responden con una carta escrita por uno de ellos.

**Verificación.** `tests/db/carta-a-los-coordis-0080.test.ts`. A mano: `select prosrc like '%from_inductors%' from pg_proc where proname = 'can_read_words';` debe dar `true`. Si no se aplica, la app sigue funcionando: guardar la carta a los coordis avisa que falta la migración, y en el pasaporte de los coordis su sobre queda sin escribir.

**Aplicada en producción:** sí, el 2027-01-02 (la aplicó el mantenedor a mano en el SQL Editor; comprobado desde fuera con una lectura: `can_read_words` ya no entrega la carta a los coordis a quien no ha iniciado sesión).

**Cómo revertir.** `delete from public.passport_words where kind = 'from_inductors';`, volver a ejecutar `can_read_words` de `0078_coordi_de_la_carrera.sql`, y restaurar las restricciones `passport_words_kind_check` y `passport_words_check` de `0065_cartas_por_coordi.sql` y `passport_words_coordi_check` de `0078`.

## 0081 — Los coordis no ven su propia carta (2027-01-02)

**Qué cambia.** `can_read_words` deja de entregar la carta general de los coordis (`coordis`) a quien coordina un comité en esa inducción. Los demás la siguen leyendo, y quien fue coordi en una inducción sigue leyendo las de las otras. No se toca nada de lo escrito.

**Por qué.** La carta es de los coordis para sus inductores; a ellos les llega la de los inductores (0080).

**Verificación.** `tests/db/carta-a-los-coordis-0080.test.ts` y `tests/db/palabras-0064.test.ts`. A mano: `select prosrc like '%''coordis'' then not exists%' from pg_proc where proname = 'can_read_words';` debe dar `true`. Si no se aplica, la app ya se la oculta a los coordis; solo la base la sigue entregando.

**Aplicada en producción:** sí, el 2027-01-02 (la aplicó el mantenedor a mano en el SQL Editor; no se comprobó desde fuera, porque sin sesión la función responde igual antes y después).

**Cómo revertir.** Volver a ejecutar `can_read_words` de `0080_carta_a_los_coordis.sql`.

## 0082 — Al Chalecómite le firma toda la generación (2027-01-02)

**Qué cambia.** Las cartas `from_neos` ya no tienen autor: la base pone como firma la generación que entró en el semestre de la inducción (`generations.term`), y la pone al día si una generación se crea, se renombra o cambia de semestre. Lo ya escrito pasa a firmarlo la generación. Los permisos no cambian.

**Por qué.** Esas palabras son siempre de toda la generación, no de una persona.

**Verificación.** `tests/db/la-generacion-firma-0082.test.ts`. A mano: `select prosrc like '%neo_generation_name%' from pg_proc where proname = 'passport_words_sign';` debe dar `true`. Si no se aplica, la app sigue funcionando: ya muestra y guarda la firma de la generación.

**Aplicada en producción:** sí, el 2027-01-02 (la aplicó el mantenedor a mano en el SQL Editor; comprobado desde fuera con una lectura sin sesión: `neo_generation_name` existe y está cerrada).

**Cómo revertir.** `drop trigger generations_resign_neos on public.generations; drop function public.passport_words_resign_neos(); drop function public.neo_generation_name(uuid);` y volver a ejecutar `passport_words_sign` de `0066_firma_con_apodo.sql`.

## 0083 — Los osos (2027-01-02)

**Qué cambia.** Al guardarse la llegada de una Carrera, además de lo de 0079 se anota por persona: `lost-barra`, `lost-pregunta` y `lost-minijuego` (su grupo fue el que más perdió de esa prueba; los empates cuentan), `swept` (perdió un cruce 3 a 0), `bottom` (quedó entre los tres últimos sin estar en el podio) y `late` (algún cruce suyo empezó tarde). A quien atendió una base: `express` y `stayed` (la base con los cruces más cortos o más largos en promedio, sin contar los que tuvieron una prueba anulada), `intense` (la que más veces apuró a los grupos), `woken` (el coordi le mandó un afán) y `var` (hubo que corregir un punto suyo). Las Carreras ya finalizadas se vuelven a anotar.

**Por qué.** La hoja de la maleta tiene hitos nuevos que salen de esos datos.

**Verificación.** `tests/db/hitos-de-la-carrera-0079.test.ts`. A mano: `select prosrc like '%base_tags%' from pg_proc where proname = 'save_passport_results';` debe dar `true`. Si no se aplica, la app sigue funcionando: «Casi casi», «Salados» y «Cuarto, qué rabia» salen igual (se cuentan de los cruces y del puesto) y los demás hitos de «Los osos», «Exprés» y los de las bases no se ganan todavía.

**Aplicada en producción:** sí, el 2027-01-02 (la aplicó el mantenedor a mano en el SQL Editor; no se comprobó desde fuera, porque sin sesión las funciones que cambia están cerradas antes y después).

**Cómo revertir.** Volver a ejecutar la función `save_passport_results` de `0079_hitos_de_la_carrera.sql`.
