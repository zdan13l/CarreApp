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
