// The closing page of an induction: where the person's group arrived and how its matches went (migration 0077). The database only announces it
// once the Carrera is finished; these are the shapes, the words and the layout of the little map, shared by the screen and the PDF.
export type Outcome = 'won' | 'lost' | 'draw'
export interface ArrivalMatch {
  round: number
  base: string
  rival: string
  outcome: Outcome
}

export interface PassportResult {
  record_id: string
  announced: boolean
  team?: string | null
  place?: number | null // null for whoever did not walk with a group: they get the podium
  teams?: number
  matches?: ArrivalMatch[]
  podium?: { place: number; team: string }[]
  awards?: string[] // what was earned in the Carrera: 'barra', 'pregunta', 'minijuego', 'sweep', 'punctual', 'judge' (migration 0079)
}

export type Arrival = { state: 'announced'; result: PassportResult } | { state: 'pending' } | { state: 'none' }

/** What the closing page of one record can say. Before migration 0077 there are no results: the running induction waits for them. */
export function arrivalOf(results: PassportResult[] | null | undefined, recordId: string, running: boolean): Arrival {
  if (!results) return running ? { state: 'pending' } : { state: 'none' }
  const result = results.find((r) => r.record_id === recordId)
  if (!result) return { state: 'none' }
  return result.announced ? { state: 'announced', result } : { state: 'pending' }
}

export const NEOS_TITLE = 'Lo importante es servirle a los neos'
export const NEOS_LINE = 'Más que el puesto, queda cómo los recibiste.'
export const OUTCOME_WORD: Record<Outcome, string> = { won: 'Ganado', lost: 'Perdido', draw: 'Empatado' }

export function tallyText(matches: ArrivalMatch[]): string {
  const count = (outcome: Outcome) => matches.filter((m) => m.outcome === outcome).length
  const [won, lost, draw] = [count('won'), count('lost'), count('draw')]
  return [`${won} ${won === 1 ? 'ganado' : 'ganados'}`, `${lost} ${lost === 1 ? 'perdido' : 'perdidos'}`, ...(draw ? [`${draw} ${draw === 1 ? 'empate' : 'empates'}`] : [])].join(' · ')
}

export const MAP_WIDTH = 300

/** The map of the way: one stop per match and the finish line, snaking in rows. Few stops are wide apart and say the name of their base. */
export function mapLayout(matches: number) {
  const stops = matches + 1 // the finish
  const named = stops <= 8
  const columns = named ? 4 : 6
  const step = named ? 40 : 28
  const rows = Math.ceil(stops / columns)
  const points = Array.from({ length: stops }, (_, i) => {
    const row = Math.floor(i / columns)
    const col = row % 2 ? columns - 1 - (i % columns) : i % columns
    return { x: Math.round((MAP_WIDTH / columns) * (col + 0.5)), y: 14 + row * step }
  })
  return { points, named, height: 14 + (rows - 1) * step + (named ? 28 : 16) }
}

/** A base name short enough for the map. */
export const shortBase = (name: string) => (name.length > 11 ? `${name.slice(0, 10)}…` : name)
