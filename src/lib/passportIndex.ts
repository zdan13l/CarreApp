import type { PageSpec } from '../components/MemberPassport'
import { committeeOf } from './committees'
import { themeOf } from './themes'

// The index of the passport: the pages of the booklet grouped by chapter, so a passport that grows with every induction can be crossed in two taps.
// A chapter is the identity page, the collection of committee stamps, ONE induction (its own pages, in order) or the blank pages at the end.
export interface IndexEntry {
  page: number // the position in the booklet, from 0
  label: string
}
export interface IndexSection {
  key: string
  title: string
  subtitle: string | null
  first: number
  entries: IndexEntry[]
}

/** What each page is called in the index (and in the bar above it). */
export function pageLabel(spec: PageSpec): string {
  switch (spec.kind) {
    case 'dni':
      return 'Documento de identidad'
    case 'cruz':
      return 'La Cruz San Pedro Claver'
    case 'insignia':
      return spec.medal.other ? 'Tu otra insignia' : 'Tu insignia'
    case 'generation':
      return 'Tu generación'
    case 'committees':
      return spec.count > 1 ? `Tus comités · ${spec.index + 1}` : 'Tus comités'
    case 'suitcase':
      return spec.count > 1 ? `Tu maleta · ${spec.index + 1}` : 'Tu maleta'
    case 'milestones':
      return `Todos los hitos · ${spec.index + 1}`
    case 'induction':
      return 'Portada de la inducción'
    case 'subtheme':
      return 'Tu subtemática'
    case 'letter':
      return spec.letter.title
    case 'committee': {
      const c = committeeOf(spec.committee)
      return c ? `Tu comité · ${c.name}` : 'Tu comité'
    }
    case 'team':
      return spec.record.role === 'base' ? 'Tu base' : spec.record.role === 'coordinator' ? 'Tu Carrera' : 'Tu grupo'
    case 'visa':
      return `Sellos · página ${spec.index + 1}`
    case 'closing':
      return 'Cierre de la inducción'
    case 'past':
      return `Tu carta · ${spec.letter.opens_in}`
    default:
      return spec.n === 0 ? 'Próxima parada' : 'Páginas en blanco'
  }
}

/** The chapter a page belongs to (the induction it is in, or the general part). */
export function chapterOf(spec: PageSpec): { key: string; title: string; subtitle: string | null } {
  switch (spec.kind) {
    case 'dni':
    case 'cruz':
    case 'insignia':
    case 'generation':
      return { key: 'dni', title: 'Tu identidad', subtitle: null }
    case 'committees':
      return { key: 'committees', title: 'Los comités', subtitle: 'Tu colección de sellos' }
    case 'suitcase':
    case 'milestones':
      return { key: 'milestones', title: 'Los hitos', subtitle: 'Se ganan con el tiempo' }
    case 'past':
    case 'blank':
      return { key: 'blank', title: 'Lo que viene', subtitle: 'Páginas para tus próximas inducciones' }
    default:
      return { key: `induction-${spec.record.id}`, title: `Inducción ${spec.record.term.name}`, subtitle: `Temática ${themeOf(spec.record.term.theme).name}` }
  }
}

/** The pages in order, cut into chapters. */
export function indexOf(specs: PageSpec[]): IndexSection[] {
  const sections: IndexSection[] = []
  specs.forEach((spec, page) => {
    const chapter = chapterOf(spec)
    let section = sections[sections.length - 1]
    if (!section || section.key !== chapter.key) {
      section = { ...chapter, first: page, entries: [] }
      sections.push(section)
    }
    // the blank pages are one line: «Páginas en blanco» once (the ticket of the next induction has its own)
    if (spec.kind === 'blank' && spec.n > 1) return
    section.entries.push({ page, label: pageLabel(spec) })
  })
  return sections
}
