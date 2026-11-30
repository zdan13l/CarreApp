// QA: edge cases of the newest helpers (careerId, filtersFromParams, committeeLogoSvg, badgeItems, byYear).
import { committeeKeyFor } from '../../src/lib/committees'
import { describe, expect, it } from 'vitest'
import { careerId, filtersFromParams, inductorsFilterLink, passesFilters } from '../../src/lib/inductors'
import { committeeLogoSvg, hexOfColour, tintStops } from '../../src/lib/committeeLogo'
import { badgeItems, type BadgeRow } from '../../src/lib/badges'
import { byYear } from '../../src/pages/admin/Generaciones'

describe('committeeKeyFor', () => {
  it('is the name in plain letters, at most 20', () => {
    expect(committeeKeyFor('Meraki', [])).toBe('meraki')
    expect(committeeKeyFor('Comité de Ñoños', [])).toBe('comitedenonos')
    expect(committeeKeyFor('Comité de Convivencia y Bienestar Universitario', [])).toBe('comitedeconvivenciay')
    expect(committeeKeyFor('Comité de Convivencia y Bienestar Universitario', [])!.length).toBeLessThanOrEqual(20)
  })
  it('two names that give the same key never fight for it: the second gets a letter more', () => {
    const first = committeeKeyFor('Comité de Convivencia y Bienestar', [])!
    const second = committeeKeyFor('Comité de Convivencia y Salud', [first])!
    expect(second).not.toBe(first)
    expect(second).toMatch(/^[a-z]{3,20}$/)
    expect(committeeKeyFor('Comité 2', ['comite'])).toBe('comiteb')
    expect(committeeKeyFor('Comité', ['comite', 'comiteb'])).toBe('comitec')
  })
  it('is null for a name with fewer than three letters, or when every key is taken', () => {
    expect(committeeKeyFor('A1', [])).toBeNull()
    expect(committeeKeyFor('¿?', [])).toBeNull()
    expect(committeeKeyFor('Meraki', ['meraki', ...[...'bcdefghijklmnopqrstuvwxyz'].map((l) => `meraki${l}`)])).toBeNull()
  })
})

describe('careerId', () => {
  it('is the same for every way of writing a career', () => {
    for (const t of ['Ingeniería de Sistemas', 'ingenieria de sistemas', 'INGENIERÍA EN SISTEMAS', 'Sistemas', ' sistemas ', 'Ingeniería   de  Sistemas', 'Ingenieria Sistemas']) expect(careerId(t), t).toBe('sistemas')
  })
  it('null, undefined and blank give an empty id, never throw', () => {
    expect(careerId(null)).toBe('')
    expect(careerId(undefined)).toBe('')
    expect(careerId('   ')).toBe('')
  })
  it('the word alone stays a career of its own', () => {
    expect(careerId('Ingeniería')).toBe('ingenieria')
  })
  it('a career written with decomposed accents (macOS / some Excel files) is the same as the composed one', () => {
    const nfd = 'Ingeniería de Sistemas'.normalize('NFD')
    expect(careerId(nfd)).toBe('sistemas')  // shortCareer reads the composed and the decomposed í alike
  })
  it('two different careers never collide', () => {
    expect(careerId('Ingeniería Civil')).not.toBe(careerId('Ingeniería Industrial'))
    expect(careerId('Ingeniería Electrónica')).not.toBe(careerId('Ingeniería Electrónica y Telecomunicaciones'))
  })
})

describe('filtersFromParams', () => {
  const p = (q: string) => filtersFromParams(new URLSearchParams(q))
  it('returns null when nothing is asked, or only blanks', () => {
    expect(p('')).toBeNull()
    expect(p('carrera=&generacion=')).toBeNull()
    expect(p('carrera=%20%20&generacion=%20')).toBeNull()
    expect(p('persona=abc')).toBeNull() // ?persona= is handled elsewhere
  })
  it('removes duplicates and mixes writings of the same career', () => {
    expect(p('carrera=Sistemas&carrera=Ingeniería+de+Sistemas&carrera=sistemas')!.careers).toEqual(['sistemas'])
  })
  it('reads generations by their key: trimmed, lower-cased, without accents (links use the key)', () => {
    expect(p('generacion=%20peluches%20')!.generations).toEqual(['peluches'])
    expect(p('generacion=Peluches')!.generations).toEqual(['peluches'])
    expect(p('generacion=Champiñones')!.generations).toEqual(['champinones'])
  })
  it('a very long or hostile value does not break it', () => {
    const f = p('carrera=' + encodeURIComponent('<script>alert(1)</script>'.repeat(50)))!
    expect(f.careers).toHaveLength(1)
    expect(passesFilters(f, { state: 'active', career: 'Sistemas' })).toBe(false)
  })
  it('round-trips with inductorsFilterLink, including a career with symbols and accents', () => {
    const link = inductorsFilterLink({ careers: ['Ingeniería de Sistemas', 'Ingeniería Civil & Ambiental'], generation: 'champinones' })
    const f = filtersFromParams(new URLSearchParams(link.split('?')[1]))!
    expect(f.careers).toEqual([careerId('Ingeniería de Sistemas'), careerId('Ingeniería Civil & Ambiental')])
    expect(f.generations).toEqual(['champinones'])
  })
  it('a person without a career passes no career filter', () => {
    expect(passesFilters({ careers: ['sistemas'], states: [], roles: [], generations: [] }, { state: 'active', career: null })).toBe(false)
    expect(passesFilters({ careers: ['sistemas'], states: [], roles: [], generations: [] }, { state: 'active', career: '' })).toBe(false)
  })
})

describe('committeeLogoSvg', () => {
  const base = { name: 'Meraki', ink: 'gold' as const, surface: 'negro' as const, uid: 'u' }
  it('is well formed for odd names (empty, one letter, 100 letters, markup, emoji, accents)', () => {
    for (const name of ['', 'A', 'X'.repeat(100), '<b>&"\'', 'Ñandú ÁÉÍ', 'Comité 🔥']) {
      const svg = committeeLogoSvg({ ...base, name })
      expect(svg.startsWith('<svg'), name).toBe(true)
      expect(svg.endsWith('</svg>'), name).toBe(true)
      expect(svg).not.toMatch(/<b>/)
      expect(svg).not.toMatch(/NaN|undefined/)
    }
  })
  it('the longest name the database accepts (30 letters) is drawn at a readable size', () => {
    const svg = committeeLogoSvg({ ...base, name: 'X'.repeat(30) })
    const size = Number(/font-size="(\d+)"/.exec(svg)![1])
    expect(size).toBeGreaterThanOrEqual(24) // of the 1000-box; below that the name is dots on the arc
  })
  it('a colour that is not #rrggbb gives NaN colours (callers must go through hexOfColour)', () => {
    expect(tintStops(['#d4a548'], '#abc').join()).toMatch(/NaN/)
    expect(hexOfColour('#abc')).toBeNull()
    expect(hexOfColour('red')).toBeNull()
    expect(hexOfColour('#AABBCC')).toBe('#aabbcc')
  })
  it('black, white and grey committees still give valid colours', () => {
    for (const ink of ['#000000', '#ffffff', '#808080']) for (const surface of ['negro', 'blanco'] as const) {
      expect(committeeLogoSvg({ ...base, ink, surface })).not.toMatch(/NaN/)
    }
  })
  it('a picture whose address has quotes cannot break out of the attribute', () => {
    const svg = committeeLogoSvg({ ...base, art: 'x" onload="alert(1)' })
    expect(svg).not.toContain('onload="alert(1)"')
  })
  it('a committee that is baked (the six) does not need the picture masks', () => {
    const svg = committeeLogoSvg({ ...base, baked: '/comites/meraki-sin-nombre.svg' })
    expect(svg).not.toContain('<mask')
    expect(svg).toContain('/comites/meraki-sin-nombre.svg')
  })
})

describe('badgeItems', () => {
  const row = (key: string, group_id: string | null, extra: Partial<BadgeRow> = {}): BadgeRow => ({ id: key, key, name: key, group_id, image_path: null, sort_order: 0, ...extra })
  it('with no data it still offers the general insignia', () => {
    const items = badgeItems([], [], [])
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ general: true, badge: null, name: 'General' })
  })
  it('keeps the groups in order, with ties by name in Spanish, and a group with no insignia row still shows (key = group id)', () => {
    const items = badgeItems(
      [{ id: 'g1', name: 'Ñ', sort_order: 1 }, { id: 'g2', name: 'Z', sort_order: 1 }, { id: 'g3', name: 'A', sort_order: 0 }],
      [{ name: 'Z2', group_id: 'g2' }, { name: 'Ángel', group_id: 'g2' }, { name: 'B', group_id: 'g2' }, { name: 'huérfana', group_id: 'nope' }],
      [row('general', null), row('x', 'g1')],
    )
    expect(items.map((i) => i.name)).toEqual(['general', 'A', 'Ñ', 'Z'])
    expect(items[1].badge).toBeNull()
    expect(items[1].key).toBe('g3')
    expect(items[3].careers).toEqual(['Ángel', 'B', 'Z2'])
  })
  it('two insignias for one group (before 0055): the first is used, nothing throws', () => {
    const items = badgeItems([{ id: 'g1', name: 'Civil' }], [], [row('a', 'g1'), row('b', 'g1')])
    expect(items[1].badge?.key).toBe('a')
  })
})

describe('byYear', () => {
  const r = (name: string, term: string | null, sort_order = 0) => ({ name, term, sort_order }) as never
  it('oldest first, no semester last, and the intersemestral (2X20) sits between the two halves', () => {
    const rows = [r('d', null, 1), r('c', '2710'), r('b', '2620'), r('a', '2610'), r('e', '2630')]
    expect([...rows].sort(byYear).map((x: { name: string }) => x.name)).toEqual(['a', 'b', 'e', 'c', 'd'])
  })
  it('is a consistent comparator (antisymmetric) with ties and missing semesters', () => {
    const rows = [r('b', '2710', 2), r('a', '2710', 2), r('c', '2710', 1), r('x', null, 0), r('y', null, 0)]
    for (const a of rows) for (const b of rows) expect(Math.sign(byYear(a, b)) + Math.sign(byYear(b, a))).toBe(0)
  })
  it('semesters of different centuries do not mix up (2910 after 2810)', () => {
    expect([r('b', '2910'), r('a', '2810')].sort(byYear).map((x: { name: string }) => x.name)).toEqual(['a', 'b'])
  })
})
