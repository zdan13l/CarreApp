import { careerKey } from '../components/CareerEmblem'

/** The name of a career without the word «Ingeniería» (Ingeniería de Sistemas → Sistemas). */
export const shortCareer = (career: string) => career.normalize('NFC').replace(/^ingenier[ií]a\s+(de\s+|en\s+)?/i, '').trim() || career

/** What the plate under a medal says: «Ingeniería» over the name of the career without that word, or «Carrera» over any other name. */
export const careerPlate = (career: string) => ({ kind: /^ingenier/i.test(career.trim()) ? 'Ingeniería' : 'Carrera', name: shortCareer(career.trim()) })

/** How the name under a medal is fitted to its plate: the longest word (it is never cut in two) and whether the whole name is a long one. */
export function plateFit(name: string): { word: number; long: boolean; narrow: boolean } {
  const word = Math.max(1, ...name.split(/\s+/).map((w) => w.length))
  return { word, long: name.length > 24, narrow: word > 13 }
}

export interface PersonMedal {
  career: string
  /** The other career of a double program (its medal can be the generic one). */
  other: boolean
}

/**
 * The medals of a person: the one of their career and, in a double program, the one of the other career. Another engineering brings its own
 * medal (two careers of the same group of careers share one, so it is shown once); a career that is not an engineering gets the generic medal.
 */
export function medalsOf(career: string | null | undefined, secondCareer?: string | null): PersonMedal[] {
  const first = career?.trim() ?? ''
  const second = secondCareer?.trim() ?? ''
  const medals: PersonMedal[] = first ? [{ career: first, other: false }] : []
  if (!second) return medals
  const key = careerKey(second)
  if (first && key !== 'general' && key === careerKey(first)) return medals
  return [...medals, { career: second, other: true }]
}

/** The drawing the app already has for each group of careers (the key is the one of its insignia: the name of the group in lower case), used until an image is uploaded. */
export const GROUP_MEDAL_CAREER: Record<string, string> = { sistemas: 'Sistemas', tronicas: 'Electrónica', industrial: 'Industrial', biomec: 'Bioingeniería', civil: 'Civil' }
