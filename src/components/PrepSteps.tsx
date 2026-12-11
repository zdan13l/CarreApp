import { ArrowRight, CheckCircle2, ChevronRight, CircleAlert, OctagonAlert, PartyPopper } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Counts } from '../lib/prepStatus'

/** The steps of Preparación, with the SAME numbers and order as the side menu. */
export const PREP_STEPS = [
  { path: 'configuracion', title: 'Configuración' },
  { path: 'tematica', title: 'Temática' },
  { path: 'grupos', title: 'Grupos participantes' },
  { path: 'bases', title: 'Bases' },
  { path: 'cruces', title: 'Cruces' },
  { path: 'inductores', title: 'Inductores' },
  { path: 'comites', title: 'Coordis y comités' },
  { path: 'pasaporte', title: 'Pasaporte' },
  { path: 'usuarios', title: 'Usuarios' },
] as const
export type PrepPath = (typeof PREP_STEPS)[number]['path']

/** The step where a thing that is missing gets fixed (the texts of `event_problems` and of the checks of the client). */
export function stepOfIssue(text: string): PrepPath {
  if (/ningún corredor|corredor designado|inductores asignados|más de una base|más de un grupo/.test(text)) return 'usuarios'
  if (/^Debe haber al menos 2 grupos|^El grupo /.test(text)) return 'grupos'
  if (/^Debe haber al menos 1 base|^La base |sello genérico/.test(text)) return 'bases'
  if (/cruces|cronograma/i.test(text)) return 'cruces'
  if (/temática/i.test(text) && !/pudieron entrar/.test(text)) return 'tematica'
  if (/palabras/i.test(text)) return 'pasaporte' // before «coordi»: the words are the coordis'
  if (/comité Carrera/i.test(text)) return 'inductores' // who coordinates the committee Carrera is chosen in Inductores
  if (/coordi/i.test(text)) return 'comites'
  if (/inductor/i.test(text)) return 'inductores'
  return 'configuracion'
}

/** What is worth checking besides what the database asks: things done in the steps that do not block enabling. */
export function reviewItems(counts: Counts): string[] {
  const out = [...counts.warnings]
  if (counts.theme === null) out.push('La carrera no tiene temática propia.')
  if (counts.matches === 0) out.push('Todavía no hay cruces: arma el cronograma desde la ronda 1.')
  const generic = counts.sealed === undefined ? 0 : counts.bases - counts.sealed
  if (generic > 0) out.push(`${generic} ${generic === 1 ? 'base imprime' : 'bases imprimen'} el sello genérico: elígele${generic === 1 ? '' : 's'} un sello.`)
  if (counts.coordinator === false) out.push('El comité Carrera no tiene coordi, así que la carrera tampoco: márcalo en Inductores.')
  if (counts.inductors === 0) out.push('Ningún inductor participa todavía en esta carrera.')
  if (counts.words === false) out.push('Faltan las palabras de los coordis para los pasaportes de esta inducción.')
  return out
}

interface Lane {
  step: number
  path: PrepPath
  title: string
  blocking: string[]
  review: string[]
}

/** Everything that is missing, by step, in the order of the menu: what blocks enabling first, then what is only recommended. */
export function lanesOf(problems: string[], review: string[]): Lane[] {
  return PREP_STEPS.map((s, i) => ({ step: i + 1, path: s.path, title: s.title, blocking: problems.filter((p) => stepOfIssue(p) === s.path), review: review.filter((w) => stepOfIssue(w) === s.path) })).filter(
    (l) => l.blocking.length + l.review.length > 0,
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// Resumen y control while the carrera is being prepared: at the top, what is MISSING, always at hand: how many steps are ready, what blocks enabling
// and what is only worth checking, grouped by the step where it is fixed, each with its link.
export function PrepBoard({ eventId, counts, problems, phase }: { eventId: string; counts: Counts; problems: string[]; phase: 'disabled' | 'enabled' }) {
  const review = reviewItems(counts)
  const lanes = lanesOf(problems, review)
  const status = stepStatus(counts, problems, review)
  const ready = status.filter((s) => s.state === 'done').length
  const blocking = problems.length
  const to = (path: string) => `/admin/carreras/${eventId}/${path}`
  const title =
    blocking > 0
      ? `${plural(blocking, 'cosa falta', 'cosas faltan')} para ${phase === 'enabled' ? 'iniciarla' : 'habilitarla'}`
      : phase === 'enabled'
        ? 'Habilitada: lista para iniciar'
        : 'Lista para habilitar'
  const sub =
    blocking > 0
      ? 'Arregla lo marcado en rojo en su paso; el botón de habilitar se enciende solo cuando no falta nada.'
      : review.length > 0
        ? `Nada la bloquea. Quedan ${plural(review.length, 'detalle recomendado', 'detalles recomendados')} por revisar.`
        : phase === 'enabled'
          ? 'Los usuarios ya entran y ven el tutorial. Iníciala abajo cuando sea la hora.'
          : 'Todo está completo. Habilítala abajo cuando quieras que los usuarios entren.'
  return (
    <section className={`card prep-board ${blocking > 0 ? 'blocked' : review.length > 0 ? 'review' : 'ready'}`} aria-label="Lo que le falta a la carrera">
      <header className="prep-board-head">
        <span className="prep-gauge" style={{ ['--done' as string]: ready / PREP_STEPS.length } as CSSProperties} role="img" aria-label={`${ready} de ${PREP_STEPS.length} pasos listos`}>
          <strong>{ready}</strong>
          <small>de {PREP_STEPS.length}</small>
        </span>
        <div className="prep-board-text">
          <span className="prep-board-kicker">{ready === PREP_STEPS.length ? 'Todos los pasos listos' : `${plural(ready, 'paso listo', 'pasos listos')}`}</span>
          <h2>{title}</h2>
          <p>{sub}</p>
        </div>
        <span className="prep-board-icon" aria-hidden="true">{blocking > 0 ? <OctagonAlert size={30} /> : review.length > 0 ? <CircleAlert size={30} /> : <PartyPopper size={30} />}</span>
      </header>
      {lanes.length > 0 && (
        <ul className="prep-lanes">
          {lanes.map((l) => (
            <li key={l.path} className={`prep-lane${l.blocking.length > 0 ? ' blocking' : ''}`}>
              <div className="prep-lane-head">
                <b className="step-no" aria-hidden="true">{l.step}</b>
                <strong>{l.title}</strong>
                {l.blocking.length > 0 && <span className="badge off">{plural(l.blocking.length, 'bloquea', 'bloquean')}</span>}
                {l.review.length > 0 && <span className="badge warn-tone">{plural(l.review.length, 'por revisar', 'por revisar')}</span>}
              </div>
              <ul className="prep-lane-items">
                {l.blocking.map((p) => <li key={p} className="blocking">{p}</li>)}
                {l.review.map((w) => <li key={w}>{w}</li>)}
              </ul>
              <Link to={to(l.path)} className="prep-lane-go">Ir a {l.title} <ArrowRight size={15} aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type StepState = 'done' | 'blocked' | 'review'

/** The state and the one line of each step, from what is there and what is missing. */
export function stepStatus(counts: Counts, problems: string[], review: string[]) {
  const issues = (path: PrepPath) => ({ b: problems.filter((p) => stepOfIssue(p) === path).length, r: review.filter((w) => stepOfIssue(w) === path).length })
  const line: Record<PrepPath, string> = {
    configuracion: 'Tiempos de traslado y carga desde un archivo',
    tematica: counts.theme ? `${counts.theme.name} · ${plural(counts.theme.subthemes, 'subtemática', 'subtemáticas')}` : counts.theme === null ? 'Sin temática propia' : 'La temática y sus subtemáticas',
    grupos: plural(counts.teams, 'grupo', 'grupos'),
    bases: counts.sealed === undefined ? plural(counts.bases, 'base', 'bases') : `${plural(counts.bases, 'base', 'bases')} · ${counts.sealed} con sello propio`,
    cruces: counts.matches > 0 ? plural(counts.matches, 'cruce armado', 'cruces armados') : 'El cronograma, ronda por ronda',
    comites: counts.coordinator === undefined ? 'Quién coordina la carrera y cada comité' : `${counts.coordinator ? 'Con coordi' : 'Sin coordi'} · ${plural(counts.committees ?? 0, 'comité', 'comités')}`,
    inductores: counts.inductors === undefined ? 'Las personas de esta carrera' : plural(counts.inductors, 'inductor participa', 'inductores participan'),
    pasaporte: counts.words === undefined ? 'Las palabras de los coordis y de cada comité' : counts.words ? 'Con las palabras de los coordis' : 'Sin las palabras de los coordis',
    usuarios: plural(counts.users, 'usuario', 'usuarios') + ' con su grupo o base',
  }
  const required: PrepPath[] = ['grupos', 'bases', 'usuarios']
  return PREP_STEPS.map((s, i) => {
    const n = issues(s.path)
    const filled = s.path === 'grupos' ? counts.teams >= 2 : s.path === 'bases' ? counts.bases >= 1 : s.path === 'usuarios' ? counts.users > 0 : s.path === 'cruces' ? counts.matches > 0 : true
    const state: StepState = n.b > 0 ? 'blocked' : n.r > 0 || !filled ? 'review' : 'done'
    return { ...s, step: i + 1, line: line[s.path], state, blocking: n.b, review: n.r, required: required.includes(s.path) }
  })
}

// The nine steps of Preparación as tiles, in the order of the menu: each says what it holds and whether it is ready, and opens its screen.
export default function PrepSteps({ eventId, counts, problems }: { eventId: string; counts: Counts; problems: string[] }) {
  const steps = stepStatus(counts, problems, reviewItems(counts))
  return (
    <section className="prep-steps" aria-label="Pasos de la preparación">
      <h2 className="prep-steps-title">Pasos de la preparación</h2>
      <ol className="prep-tiles">
        {steps.map((s) => (
          <li key={s.path}>
            <Link to={`/admin/carreras/${eventId}/${s.path}`} className={`card prep-tile ${s.state}`}>
              <b className="step-no" aria-hidden="true">{s.step}</b>
              <span className="prep-tile-text">
                <strong>{s.title}</strong>
                <small>{s.line}</small>
              </span>
              <span className="prep-tile-state">
                {s.state === 'done' ? (
                  <><CheckCircle2 size={16} aria-hidden="true" /> Listo</>
                ) : s.state === 'blocked' ? (
                  <><OctagonAlert size={16} aria-hidden="true" /> {plural(s.blocking, 'falta', 'faltan')}</>
                ) : (
                  <><CircleAlert size={16} aria-hidden="true" /> {s.review > 0 ? 'Revisar' : 'Pendiente'}</>
                )}
                {s.required && <em>obligatorio</em>}
              </span>
              <ChevronRight size={18} aria-hidden="true" className="prep-tile-go" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
