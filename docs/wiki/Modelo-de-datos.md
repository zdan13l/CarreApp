# Modelo de datos

Definido en [`supabase/migrations/0001_initial_schema.sql`](https://github.com/zdan13l/CarreApp/blob/main/supabase/migrations/0001_initial_schema.sql).

## Diagrama entidad-relación

```mermaid
erDiagram
  events ||--o{ teams : tiene
  events ||--o{ bases : tiene
  events ||--o{ matches : tiene
  profiles ||--o{ base_staff : atiende
  bases ||--o{ base_staff : "es atendida por"
  bases ||--o{ base_questions : "hasta 3"
  bases ||--o| base_details : "información privada"
  teams ||--o| team_locations : "última ubicación"
  teams ||--o{ team_runners : "es acompañado por"
  profiles ||--o{ team_runners : corre
  bases ||--o{ matches : "se juega en"
  teams ||--o{ matches : "team_a / team_b"
  matches ||--o{ match_scores : "3 ítems"
  teams ||--o{ match_scores : gana
  matches ||--o{ score_audit : registra

  events {
    uuid id PK
    text name
    bool is_active "solo una activa: es phase distinto de disabled"
    text phase "disabled, enabled, started o finished (0032)"
    timestamptz started_at "al iniciar (0032)"
    timestamptz finished_at "al terminar (0032)"
  }
  profiles {
    uuid id PK "= auth.users.id"
    text username UK
    text full_name
    enum role "admin | base | runner"
  }
  teams {
    uuid id PK
    uuid event_id FK
    text name
    text photo_path
  }
  bases {
    uuid id PK
    uuid event_id FK
    text name
    text location_photo_path "foto del lugar"
    float lat "ubicación en el mapa"
    float lng
  }
  team_locations {
    uuid team_id PK_FK
    float lat
    float lng
    timestamptz updated_at "última ubicación del corredor GPS"
  }
  base_details {
    uuid base_id PK_FK
    text info "información que se da; PRIVADA (admin y su base)"
  }
  base_questions {
    uuid base_id FK
    smallint position "1 a 3"
    text question "PRIVADAS (admin y su base)"
  }
  base_staff {
    uuid base_id FK
    uuid user_id FK
  }
  team_runners {
    uuid team_id FK
    uuid user_id FK
    bool is_gps_tracker "solo uno por grupo"
  }
  matches {
    uuid id PK
    uuid base_id FK
    int round_number
    uuid team_a FK
    uuid team_b FK
    enum status "pending | in_progress | finished"
  }
  match_scores {
    uuid match_id FK
    enum item "barra | pregunta | minijuego"
    uuid winner_team_id "obligatorio salvo ítem invalidado"
    uuid awarded_by FK
  }
  score_audit {
    bigint id PK
    uuid match_id
    text action "insert | update | delete"
    uuid old_winner
    uuid new_winner
    uuid changed_by
  }
```

## Pasaporte personal (migración 0023)

```mermaid
erDiagram
  terms ||--o{ events : "tiene Carreras"
  terms ||--o{ passport_records : "un registro por persona"
  terms ||--o{ term_committees : "palabras de cada comité (antes de 0064)"
  terms ||--o{ passport_words : "cartas con firma"
  passports ||--o{ passport_records : "uno por semestre"
  teams ||--o{ passport_records : "hasta dos corredores"
  bases ||--o{ passport_records : "su inductor"
  passport_records ||--o{ passport_stamps : "sellos para siempre"
  passports ||--o{ future_letters : "cartas a su yo del futuro"
  passport_records ||--o| passport_results : "la llegada, al finalizar"
  terms {
    uuid id PK
    text name "2026-2"
    text theme "mitologias"
    bool is_current "uno solo"
    text welcome "palabras de los coordinadores"
  }
  passport_words {
    text kind "coordis, committee, to_lead, to_neos, from_neos, to_group o from_group"
    uuid coordi_id "quien la escribe o la recibe"
    text committee
    text message "hasta 3000"
    uuid author_id
    text author_name "apodo con el que firma"
  }
  passport_results {
    uuid record_id PK
    int place "puesto del grupo"
    int teams
    jsonb matches "rival, base y ganado o perdido"
    jsonb podium "para quien no tuvo grupo"
  }
  future_letters {
    uuid passport_id PK
    text opens_in PK "código de la inducción que la abre"
    text message "hasta 3000; sellada hasta entonces"
    timestamptz written_at
    timestamptz opened_at
  }
  term_committees {
    uuid term_id PK
    text committee PK
    text message "palabras del comité"
  }
  passports {
    uuid id PK "= auth.users"
    text username
    text full_name
    text photo_path
    text nickname "lo pone el coordinador, una vez"
    text symbol "ícono que la representa"
    text generation "lo pone el coordinador"
    text joined_term "cuándo entró a la inducción"
  }
  passport_records {
    uuid id PK
    text role "runner | base | coordinator"
    text career
    text culture "la de su carrera en la temática"
    text committee "clausura | meraki | conzumo | carrera | caos"
    bool committee_lead "coordina el comité principal (dorado)"
    text_array extra_committees "los otros comités (0027)"
    text_array extra_leads "los de esos que coordina (0027)"
    uuid team_id "solo si corre"
    uuid base_id "solo si es base"
  }
  passport_stamps {
    uuid id PK
    text kind "visited | hosted | coordinated"
    text event_name
    text base_name
    int round_number
  }
```

**Generaciones (0039):** `generations` es un catálogo global y permanente (clave = nombre sin tildes, semestre de entrada, sello de siempre y sello editado: forma, color, imagen). `passports.generation` guarda los nombres exactos del catálogo (uno, o dos separados por « / ») y un disparador rechaza lo que no esté; una generación con personas no se borra ni se renombra.

**Carrera de la persona (0043):** `passports.career` guarda la carrera universitaria de la persona (una para toda su vida en la inducción; `passport_records.career` sigue guardando la de cada semestre). `joined_term` ya no se escribe: un disparador lo llena con el semestre de la generación de la persona.

**Inducciones y doble programa (0044):** `passport_records.disabled` marca a la persona como deshabilitada en esa inducción (queda sin grupo ni base); la vista `passport_inductions` cuenta cuántos semestres tiene cada persona sin estar deshabilitada (es lo que lleva el pasaporte). `passports.second_career` guarda la otra carrera del doble programa (la primera sigue en `passports.career`).

**Cumpleaños (0047):** `passports.birth_date` (opcional, 1900–2100, solo el coordi la escribe). El código del pasaporte es `PUJ-DDMMAAAA` con esa fecha (`lib/birthday.ts`; sin fecha, el número de antes sacado del id) y la página de identidad muestra la edad calculada.

**Inducciones previas y entrada automática (0045):** `passports.prior_inductions` (0 a 40, fija, solo el coordi) son las inducciones de antes de CarreApp y la vista `passport_inductions` suma a ese número los semestres con registro no deshabilitado. `create_event()` llama a `enroll_active_inductors()`, que crea el registro (corredor, carrera de la persona, subtemática de su carrera en la temática de esa carrera según `career_culture()`) de cada inductor activo.

**Canción (0042):** `passports.song` (jsonb) guarda el fragmento de 30 s que caracteriza a la persona (título, artista, audio, carátula y enlace, todo de Apple Music; un disparador lo valida). Reemplaza al símbolo personal (`symbol`, `symbol_label`, sin uso).

**Sellos de una carrera (0040):** `event_seals` (kind, ref, forma, color, imagen) siempre pertenece a una carrera y solo puede ir en un elemento de ella (`event_seals_valid_ref`); se borra con su elemento. Los sellos de generación son globales (`generations`).

## Catálogo global (comités, grupos de carreras, insignias, generaciones)
Se edita desde el panel (Administración global) y lo lee toda la app; solo el coordi escribe, todos los usuarios con sesión leen.

| Tabla | Qué guarda | Notas |
|---|---|---|
| `committees` | los comités: `key` (3 a 20 letras), `name`, `tagline`, `general_phrase`, `description`, `ink`, `active` | `color` `#rrggbb` a libre elección (0052; vacío = el color de su logo o su tinta), `logo_path` de la imagen del logo en `photos/committees/` (0053; sin «..», 0057); un comité con personas en pasaportes no se elimina (0050) |
| `career_groups` + `careers` | los grupos de carreras y sus carreras (cada carrera en un solo grupo) | `color` a libre elección (0056); crear, renombrar o borrar un grupo crea, renombra o borra su insignia (0055) |
| `badges` | las insignias: una por grupo y la **general** | `image_path` es el logo en el centro de la medalla; un grupo tiene una sola (`badges_one_per_group`); la general (`key = 'general'`, sin grupo) no se mueve ni se borra (0055, 0057) |
| `generations` | las generaciones: `key` (sale del nombre), `name`, semestre, sello | el nombre no puede llevar «/», «,» ni «+» (0057); solo se cambia con `rename_generation()` (0054), que actualiza a todas las personas que la tienen; una con personas no se borra (0039) |

## Reglas de negocio (las hace cumplir la base de datos)

| Regla | Cómo se garantiza |
|---|---|
| Dos grupos **no se enfrentan más de una vez** en toda la Carrera (sin importar el orden) | Índice único sobre `(event_id, least(team_a, team_b), greatest(team_a, team_b))` |
| Un grupo **no puede estar en dos bases** en la misma ronda | Trigger `validate_match` |
| Una base atiende **un solo cruce por ronda** | `unique (base_id, round_number)` |
| Un grupo no se enfrenta a sí mismo | `check (team_a <> team_b)` |
| Los grupos y la base de un cruce son de la **misma Carrera** | Trigger `validate_match` |
| Cada ítem se puntúa **una sola vez** por cruce | `unique (match_id, item)` |
| El ganador es **uno de los dos grupos** del cruce (siempre hay ganador) | Trigger `validate_score` |
| Una base solo puntúa **sus** cruces | Política RLS `scores_base_insert` |
| Solo el coordinador **corrige o borra** puntajes | Políticas RLS (solo admin en update/delete) |
| Todo cambio de puntaje queda **auditado** | Trigger `after_score_change` → `score_audit` |
| El estado del cruce se actualiza solo (1–2 ítems = en juego, 3 = terminado) | Trigger `after_score_change` |
| Solo una Carrera activa a la vez | Índice único parcial en `events(is_active)` |
| Estados de la Carrera y pasos válidos | `events.phase` + trigger `events_a_sync_phase` + `event_action()` (0032) |
| Una base solo actúa con la Carrera Iniciada | `staff_can_act()` en las políticas y funciones de escritura (0032) |
| Solo un corredor transmite GPS por grupo | Índice único parcial en `team_runners(team_id)` |
| Un comité puede tener **varios coordinadores** (Caos tiene dos), todos con sello dorado | Sin índice único desde 0026 (antes lo había, 0024) |
| Nadie edita su propio pasaporte (todo lo pone el coordinador; el @ y la contraseña los cambia el servidor) | Sin política de escritura para la persona y disparador `passports_guard` (0025) |
| Un solo semestre vigente | Índice único parcial en `terms(is_current)` |
| Una persona tiene **un registro por semestre**; un grupo tiene **hasta tres personas** (0063; antes dos), del mismo semestre | `unique (passport_id, term_id)` y trigger `validate_passport_record` |
| Los sellos del pasaporte se archivan **antes** de reiniciar la Carrera | Trigger `events_archive_stamps` (alfabéticamente antes que `events_reset_on_deactivate`) |
| Al desactivar, los puntajes se guardan en el historial (`event_archives`, con nombres) antes del reinicio | Trigger `events_archive_scores` (0028, antes de `events_archive_stamps` y `events_reset_on_deactivate`) |

## Ranking
**Rondas de descanso (0067):** `events.rest_rounds` guarda los números de ronda en los que en todas las bases solo se juega la pregunta: `validate_score` rechaza barra y minijuego, el cruce termina con un ítem y una ronda con puntos no cambia (`events_rest_rounds_guard`).

La vista `team_standings` suma los puntos de cada grupo (cada `match_scores` ganado = 1 punto). Es `security_invoker`, o sea que respeta los permisos de quien consulta.

## Cosas que **aún no** valida la base de datos (se validarán en la app)
- Que todos los grupos y bases tengan **nombre y foto** antes de activar la Carrera (las columnas de foto aceptan `null` mientras se edita).
- Que todos los grupos jueguen contra todos o cumplan el cronograma completo (Bloque 3).
