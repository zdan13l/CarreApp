import type { CSSProperties } from 'react'

// The colour of each group of careers is fixed: Sistemas orange, Biomec green, Tronicas red, Industrial yellow, Civil blue (the tokens `--tone-*` of
// index.css, one for the light and one for the dark theme). The group is recognised by its INSIGNIA (the key it was created with: it does not change
// when the coordi renames the group, so «Sistemas» renamed to anything keeps the orange); a group without an insignia is recognised by its name.
// The groups that may come take the other colours in turn.
export const slugName = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
export const FIXED_TONES = ['sistemas', 'biomec', 'tronicas', 'industrial', 'civil']
const EXTRA_TONES = ['purple', 'teal', 'pink']

type G = { id: string; name: string; color?: string | null }

/** The fixed tone of a group (`sistemas`…), from its insignia key or, without one, from its name; undefined for a new group. */
export const fixedToneOf = (g: G, insigniaKey?: string | null): string | undefined => [insigniaKey, slugName(g.name)].find((k): k is string => Boolean(k) && FIXED_TONES.includes(k as string))

/** A class (`tone-sistemas`…) for the five groups, or an inline `--accent` for the others. `keyOf` gives the insignia key of each group (by its id). */
export function toneOf(groups: G[], g: G, keyOf: (id: string) => string | null | undefined = () => undefined): { className?: string; style?: CSSProperties } {
  if (g.color) return { style: { ['--accent' as string]: g.color } } // the colour the coordi chose (0056)
  const fixed = fixedToneOf(g, keyOf(g.id))
  if (fixed) return { className: `tone-${fixed}` }
  const n = groups.filter((x) => !x.color && !fixedToneOf(x, keyOf(x.id))).findIndex((x) => x.id === g.id)
  return { style: { ['--accent' as string]: `var(--tone-${EXTRA_TONES[Math.max(0, n) % EXTRA_TONES.length]})` } }
}

const FIXED_VAR: Record<string, string> = { sistemas: 'orange', biomec: 'green', tronicas: 'red', industrial: 'yellow', civil: 'blue' }
/** The CSS colour a group has today (its own, or the one of its tone), to start the colour chooser from it. */
export function toneColourOf(groups: G[], g: G, keyOf: (id: string) => string | null | undefined = () => undefined): string {
  if (g.color) return g.color
  const fixed = fixedToneOf(g, keyOf(g.id))
  if (fixed) return `var(--tone-${FIXED_VAR[fixed]})`
  const n = groups.filter((x) => !x.color && !fixedToneOf(x, keyOf(x.id))).findIndex((x) => x.id === g.id)
  return `var(--tone-${EXTRA_TONES[Math.max(0, n) % EXTRA_TONES.length]})`
}
