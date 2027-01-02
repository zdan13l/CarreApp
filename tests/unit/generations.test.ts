// The generations: a global catalog with a seal each; the seal the coordi edits replaces the one the app brings.
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import GenerationSeals from '../../src/components/GenerationSeal'
import SealEditor from '../../src/components/SealEditor'
import { GENERATIONS, generationKeyOf, generationsOf, sealedGenerationsOf, setGenerations, type GenerationRow } from '../../src/lib/seals'

const base = (r: Partial<GenerationRow> & { key: string; name: string }): GenerationRow => ({ term: null, sort_order: 1, kind: null, ink: 1, source_file: null, shape: null, color: null, image_path: null, ...r })
const original = GENERATIONS.map((g) => base({ key: g.key, name: g.name, term: g.term, kind: g.kind, ink: g.ink, source_file: g.source?.file ?? null, sort_order: GENERATIONS.indexOf(g) }))
afterEach(() => setGenerations(original, (p) => p))
const seals = (text: string) => renderToStaticMarkup(createElement(GenerationSeals, { generation: text }))

describe('the generation catalog', () => {
  it('starts with the five of the app and resolves names with or without accents, one or two at once', () => {
    expect(GENERATIONS.map((g) => g.name)).toEqual(['Champiñones', 'Peluches', 'Barbies', 'Minichips', 'Textiles'])
    expect(generationsOf('champiñones / BARBIES').map((g) => g.key)).toEqual(['champinones', 'barbies'])
    expect(generationsOf('Pendiente')).toEqual([])
    expect(generationKeyOf('Champiñones')).toBe('champinones') // the same rule as the database (generation_plain)
  })
  it('a generation without a seal shows none, and the one the app brings is its silhouette with its picture', () => {
    expect(sealedGenerationsOf('Textiles').length).toBe(1)
    setGenerations([...original, base({ key: 'sinsello', name: 'Sin Sello' })], (p) => p)
    expect(sealedGenerationsOf('Sin Sello')).toEqual([])
    expect(seals('Sin Sello')).toBe('')
    // one added in the table with a drawing and no logo of the app: the drawing goes inside its silhouette
    setGenerations([...original, base({ key: 'mariposas', name: 'Mariposas', kind: 'arch', source_file: 'ink/gen-peluches.png' })], (p) => p)
    expect(seals('Mariposas')).toContain('gen-peluches.png')
    expect(seals('Mariposas')).not.toContain('event-seal')
  })
  it.each(['toño', 'Funados', 'Fantasmitas', 'Textiles', 'Champiñones', 'Peluches', 'Barbies', 'Minichips'])('%s brings its whole logo: drawn as it is, with no silhouette around it, also after reading the table', (name) => {
    const key = generationKeyOf(name)
    const file = key === 'tono' ? 'ogs' : key // «toño» is the generation of the OG's logo
    // the table still says what the generation had before (Barbies: a ticket with a drawing): the logo replaces it
    // (Funados and Fantasmitas only exist in the table)
    const table = [...original, base({ key: 'tono', name: 'toño' }), base({ key: 'funados', name: 'Funados' }), base({ key: 'fantasmitas', name: 'Fantasmitas' })].map((r) => (r.key === key ? { ...r, kind: 'ticket' as const, source_file: 'ink/gen-barbies.png' } : r))
    const inTheApp = original.some((r) => r.key === key)
    for (const again of inTheApp ? [false, true] : [true]) {
      if (again) setGenerations(table, (p) => p)
      const html = seals(name)
      expect(html).toContain(`generaciones/${file}.webp`)
      expect(html).toContain('logo-seal')
      expect(html).not.toContain('shape-seal')
      expect(html).not.toContain('gen-barbies.png')
    }
    expect(existsSync(`public/sellos/generaciones/${file}.webp`)).toBe(true)
  })
  it('the seal the coordi edits (shape, colour, picture) is shown instead of the one of always, in every passport', () => {
    setGenerations(original.map((r) => (r.key === 'barbies' ? { ...r, shape: 'hexagon', color: '#ff00aa', image_path: 'generations/x.png' } : r)), (p) => `https://files.test/${p}`)
    const html = seals('Barbies')
    expect(html).toContain('event-seal')
    expect(html).toContain('#ff00aa')
    expect(html).toContain('https://files.test/generations/x.png')
    expect(html).not.toContain('generaciones/barbies.webp')
  })
  it('an edit with only shape and colour keeps the picture the app brings; a generation with no seal gets one once it is edited', () => {
    setGenerations([...original.map((r) => (r.key === 'minichips' ? { ...r, shape: 'circle' as const, color: '#445566' } : r)), base({ key: 'mariposas', name: 'Mariposas', source_file: 'ink/gen-peluches.png', shape: 'shield', color: '#112233' })], (p) => p)
    expect(seals('Mariposas')).toContain('gen-peluches.png')
    expect(sealedGenerationsOf('Minichips').length).toBe(1)
    expect(seals('Minichips')).toContain('event-seal')
    expect(seals('Minichips')).not.toContain('minichips.webp') // the edit wins; a colour logo never goes inside a silhouette as ink
  })
  it('renaming «toño» to «OG\'s» keeps its logo: the database makes the key from the new name', () => {
    setGenerations([...original, base({ key: 'ogs', name: "OG's" })], (p) => p)
    expect(generationKeyOf("OG's")).toBe('ogs')
    expect(seals("OG's")).toContain('generaciones/ogs.webp')
  })
  it('a person with two generations gets both seals', () => {
    expect(sealedGenerationsOf('Champiñones / Barbies').length).toBe(2)
  })
  it('a new generation from the database joins the list, in its order', () => {
    setGenerations([...original, base({ key: 'mariposas', name: 'Mariposas', term: '2810', sort_order: 99, shape: 'oval', color: '#123456' })], (p) => p)
    expect(GENERATIONS[GENERATIONS.length - 1].name).toBe('Mariposas')
    expect(sealedGenerationsOf('Mariposas').length).toBe(1)
  })
})

describe('the workshop with a generation that brings its logo', () => {
  const logo = createElement('img', { alt: 'el logo' })
  const editor = (over: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(SealEditor, { name: 'Barbies', defaultColor: '#112233', builtIn: logo, resetLabel: 'Volver al de siempre', onSave: async () => null, ...over }))
  it('shows the logo as it is, and cannot save over it before something is chosen', () => {
    const html = editor()
    expect(html).toContain('alt="el logo"')
    expect(html).toContain('El logo que trae la app')
    expect(html).toMatch(/<button[^>]*class="seal-save"[^>]*disabled=""/)
    expect(html).not.toContain('aria-checked="true"')
  })
  it('says so when a saved seal hides the logo', () => {
    const html = editor({ design: { shape: 'scallop', color: '#572800', imagePath: null, imageUrl: null } })
    expect(html).toContain('este sello lo tapa')
    expect(html).not.toContain('alt="el logo"')
  })
})
