// What is missing in a step of the preparation, in pieces so it can be read at a glance (StepGaps): how many, of what, which ones and what to do.
export interface Gap {
  label: string // «base sin foto del lugar», said after its count; the whole phrase when there is no count
  count?: number
  names?: string[] // who or what is missing it
  hint?: string // what to do, or why it matters
  blocking?: boolean // it keeps the carrera from being enabled
}

/** A gap of `count` things, with the words for one and for several. */
export const gap = (count: number, one: string, many: string, rest: Omit<Gap, 'label' | 'count'> = {}): Gap => ({
  count,
  label: count === 1 ? one : many,
  ...rest,
})

/** The same gap as one sentence. */
export function gapText(g: Gap): string {
  const head = g.count === undefined ? g.label : `${g.count} ${g.label}`
  const tail = [g.names?.join(', '), g.hint].filter(Boolean).join('. ')
  return `${head}${tail ? `: ${tail}` : ''}.`
}

/** The sentences of the checklist (`event_problems` of the database and the checks of the client), by what they are about. */
const SENTENCES: { re: RegExp; one: string; many: string; who?: (m: RegExpExecArray) => string }[] = [
  { re: /^El grupo "(.+)" no tiene foto\.$/, one: 'grupo sin foto', many: 'grupos sin foto' },
  { re: /^El grupo "(.+)" no tiene ningún corredor/, one: 'grupo sin corredor', many: 'grupos sin corredor' },
  { re: /^El grupo "(.+)" no tiene corredor designado/, one: 'grupo sin quién transmita el GPS', many: 'grupos sin quién transmita el GPS' },
  { re: /^La base "(.+)" no tiene foto del lugar\.$/, one: 'base sin foto del lugar', many: 'bases sin foto del lugar' },
  { re: /^La base "(.+)" no tiene la información/, one: 'base sin la información que se da', many: 'bases sin la información que se da' },
  { re: /^La base "(.+)" tiene (\d+) de 5 preguntas/, one: 'base con menos de 5 preguntas', many: 'bases con menos de 5 preguntas', who: (m) => `${m[1]} (${m[2]})` },
  { re: /^La base "(.+)" no tiene inductores/, one: 'base sin usuario que la atienda', many: 'bases sin usuario que las atienda' },
  { re: /^La base "(.+)" no tiene ubicación/, one: 'base sin ubicación en el mapa', many: 'bases sin ubicación en el mapa' },
  { re: /^(.+) está asignado a más de una base\.$/, one: 'persona en más de una base', many: 'personas en más de una base' },
  { re: /^(.+) está en más de un grupo\.$/, one: 'persona en más de un grupo', many: 'personas en más de un grupo' },
]

/** The same things said in pieces: those about the same subject are counted together and named; the rest keep their first clause. */
export function gapsOfSentences(sentences: string[], blocking = false): Gap[] {
  const out: Gap[] = []
  const found = new Map<number, { count: number; names: string[]; at: number }>()
  for (const text of sentences) {
    const i = SENTENCES.findIndex((x) => x.re.test(text))
    if (i >= 0) {
      const m = SENTENCES[i].re.exec(text)!
      const g = found.get(i) ?? { count: 0, names: [], at: out.push({ label: '' }) - 1 }
      g.count++
      g.names.push(SENTENCES[i].who?.(m) ?? m[1])
      found.set(i, g)
      out[g.at] = gap(g.count, SENTENCES[i].one, SENTENCES[i].many, { names: g.names, blocking })
      continue
    }
    const generic = /^(\d+) bases? imprimen? el sello genérico/.exec(text)
    if (generic) out.push(gap(Number(generic[1]), 'base sin sello propio', 'bases sin sello propio', { blocking }))
    else out.push({ label: text.split(/[:,] /)[0].replace(/\.$/, ''), blocking })
  }
  return out
}
