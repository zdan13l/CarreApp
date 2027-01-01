# Roles y permisos

Hay **tres roles**. Los permisos se aplican en la **base de datos** (RLS), no solo ocultando botones: aunque alguien manipule la app, Postgres rechaza lo que su rol no permite.

| Acción | Admin (coordinador) | Base | Corredor |
|---|:-:|:-:|:-:|
| Crear / eliminar usuarios y cambiar contraseñas | Sí | No | No |
| Configurar Carrera, grupos, bases, corredores | Sí | No | No |
| Armar cruces y rotación | Sí | No | No |
| Ver ranking en vivo, grupos, cruces, y de cada base su nombre y foto | Sí | Sí | Sí |
| Ver la **información y las preguntas** de una base | Sí | **Solo la suya** | **No** |
| Registrar puntajes | Sí | **Solo de su base** | No |
| Confirmar que llegaron ambos grupos | Sí | **Solo su base** | No |
| Cambiar la foto de la base | Sí | **Solo la suya** | No |
| Corregir o borrar un puntaje ya enviado | **Sí (único)** | No | No |
| Invalidar un ítem que no se jugó | **Sí (único)** | No | No |
| Configurar el tiempo de traslado (general y por tramo) y enviar avisos de demora | **Sí (único)** | No | No |
| Mandar un aviso a los grupos de un cruce | Sí (todos) | **Solo de su base** | No |
| Recibir notificaciones y sonido de demora | — | — | **Sí** (solo corredores) |
| Recibir los avisos de su cruce | — | Sí | Sí |
| Ver el registro de auditoría | Sí | No | No |
| Ver perfiles de otros usuarios | Sí | No (solo el suyo) | No (solo el suyo) |
| Ver el mapa con la ubicación de todos | Sí | No | No |
| Transmitir su ubicación | — | — | Solo el corredor designado del grupo |
| Fijar la ubicación de una base en el mapa | Sí | **Solo la suya** | No |
| Ver su ruta a pie a la siguiente base | — | — | Sí (su posición queda en su teléfono) |

## Notas
- Hay **un solo admin**: el coordinador del comité de Carrera, que cambia cada semestre. Para traspasarlo se crea otro admin y se elimina el anterior.
- Una base con varios inductores: todos los asignados en `base_staff` pueden puntuar los cruces de esa base, y la regla de un puntaje por ítem evita que se pisen.
- No hay empates por ítem: siempre se elige un ganador. Si dos grupos quedan igualados en el total, se desempata en la vida real.
- Los **neos no usan la app**.

## Seguridad de las claves
| Clave | Dónde vive | Quién la puede ver |
|---|---|---|
| `anon` (pública) | Frontend (`VITE_SUPABASE_ANON_KEY`) | Cualquiera; es segura porque RLS protege los datos |
| `service_role` (secreta) | Solo variable de entorno de Vercel (`SUPABASE_SERVICE_ROLE_KEY`) | Nadie fuera del servidor. **Salta RLS**; no debe ir en el repo, el navegador ni chats |

Si la `service_role` se llega a exponer, se **regenera** en Supabase (Project Settings > API) y se actualiza en Vercel.

## Pasaporte personal (migración 0023)
Además de los tres roles de la operación, cada inductor tiene un **usuario personal** que solo abre su **pasaporte personal**. Ese usuario **no tiene perfil**: ninguna política le da filas de grupos, bases, cruces, puntajes ni perfiles, así que no puede entrar a la Carrera con él. Lee únicamente su propia persona, sus registros por semestre y sus sellos (más la lista de semestres), y dos funciones que solo devuelven nombres y cruces terminados (`my_passport_context()`, `my_live_stamps()`). El coordinador crea, enlaza (corredor → grupo de dos, base → base), cambia de papel, sube la foto y elimina; la persona no puede escribir en su fila (desde 0025 ninguna política la deja): papel, comité, generación, ingreso y apodo los pone el coordinador. Lo suyo lo cambia a través del servidor (`api/account.ts`, solo para usuarios con pasaporte): su **@ y su contraseña**, con la contraseña actual, y su **foto**, con la sesión abierta (el servidor solo acepta una imagen JPEG, la guarda en `users/` y borra la anterior). Si olvida la contraseña, el coordinador le genera una nueva. Quien corre entra a la operación con el **usuario del grupo**, y quien califica, con el de su base.

### La llegada en el pasaporte (migración 0077)

Solo **después de finalizada** la Carrera, cada inductor ve en su pasaporte el puesto de su grupo y contra quién ganó o perdió (sin puntos); quien no corrió con un grupo ve el podio. La tabla no tiene políticas: cada quien lee lo suyo con `my_passport_results()`.

### La carta a tu yo del futuro (migración 0076)

La escribe solo quien tiene pasaporte y queda **sellada**: desde la app nadie la lee hasta que empiece la siguiente inducción, ni quien la escribió ni el coordi. La tabla no tiene políticas; todo pasa por `write_future_letter()` y `my_future_letters()`. Quien administra la base con SQL sí puede ver las filas.

### Las cartas del pasaporte (migraciones 0064 a 0066 y 0078)

| Texto | Quién lo escribe | Quién lo lee |
|---|---|---|
| Coordis → inductores | el coordinador; la firman todos los coordis | todos los inductores |
| Cada coordi → su comité | el coordinador, a nombre de ese coordi | solo las personas de ese comité |
| Comité → cada coordi | el coordinador, a nombre de alguien del comité | solo ese coordi |
| Neoinductores → cada persona del Chalecómite | el coordinador, a nombre de un neoinductor | solo esa persona |
| Coordi de la carrera → su grupo | el coordinador, a nombre del coordi | los inductores de ese grupo de carrera |
| Grupo de carrera → coordi | el coordinador, a nombre de alguien del grupo | solo ese coordi |

El coordi de una carrera es quien estudia ahí y coordina un comité distinto del Chalecómite; quien solo coordina el Chalecómite le escribe solo a su comité.

Solo el coordinador (admin) crea, edita o borra; la base de datos decide quién lee (`can_read_words`).

## Usuarios y Carreras
Corredores e inductores pertenecen a **una** Carrera (`profiles.event_id`) y no pueden asignarse a otra; el coordinador no pertenece a ninguna y ve todas. Ver [Registro SQL](Registro-SQL) `0014`.

## El catálogo global
Comités, grupos de carreras, insignias y generaciones los lee cualquier usuario con sesión y **solo el coordinador** los escribe (RLS `is_admin()`). Las funciones `rename_career()` (0048) y `rename_generation()` (0054) son del coordinador y cambian un nombre en el catálogo y en todas las personas que lo guardan; la insignia general no se mueve ni se borra (0055, 0057).

## Lo que cada rol puede leer (desde la migración 0019)
- Cada persona lee solo los datos de **su Carrera**; el coordinador lee todas.
- **Puntajes** (y el ranking): solo el coordinador, el inductor de esa base y los corredores de ese cruce. Los demás no pueden saber quién va ganando.
- **El @ de los demás equipos** (`team_contacts()`, 0021): cada corredor ve el usuario (el @ con el que se inicia sesión) de los corredores de su propia Carrera, para poder encontrarlos; el coordinador ve todos y las bases y los anónimos nada. Como ese usuario es también el de inicio de sesión, las contraseñas sugeridas llevan cuatro dígitos al azar (no bastan las listas de palabras, que son públicas), y las contraseñas emitidas antes de este cambio se pueden regenerar con *Cambiar contraseña* en *Usuarios* antes del día real.
- **Avisos**: los corredores ven los avisos para grupos de sus cruces y los que el coordi manda a todos los grupos o al suyo; el inductor ve los de su base y los que el coordi manda a todas las bases o a la suya; solo el coordinador puede avisar a una base o a todos (0069: `alerts.audience`), y una base solo avisa a los grupos de su cruce. Cada quien confirma «Entendido» (`alert_acks`: ve solo la suya; el coordi ve todas).
- **Eliminar una Carrera** solo es posible si está desactivada.
- **Estados de la Carrera (0032):** solo el coordinador la mueve (`event_action`: habilitar, iniciar, terminar, deshabilitar, reiniciar). Una base solo puede confirmar llegadas, calificar, avisar y confirmar la rotación con la Carrera **Iniciada** (`staff_can_act`); en Habilitada y Terminada solo lee. El coordinador corrige en cualquier estado.
