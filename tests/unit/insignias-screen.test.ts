// The Insignias screen and the insignias section of the seal workshop: the general one and one per group, three to a row, no hand-made insignias.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { badgeImageProblem, badgeItems, GENERAL_BADGE, type BadgeRow } from '../../src/lib/badges'
import BadgeArt from '../../src/components/BadgeArt'
import { badgePicture, setBadgePictures } from '../../src/lib/badgePictures'
import { SECTIONS } from '../../src/lib/sealElements'
import { InsigniasView } from '../../src/pages/admin/Insignias'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const groups = [{ id: 'g2', name: 'Sistemas', sort_order: 2 }, { id: 'g1', name: 'Tronicas', sort_order: 1 }, { id: 'g3', name: 'Arquitectura', sort_order: 3 }]
const careers = [{ name: 'Redes', group_id: 'g1' }, { name: 'Electrónica', group_id: 'g1' }, { name: 'Sistemas', group_id: 'g2' }]
const badge = (key: string, group_id: string | null, image_path: string | null = null): BadgeRow => ({ id: `b-${key}`, key, name: key, group_id, image_path, sort_order: 0 })
const badges = [badge('general', null), badge('tronicas', 'g1', 'badges/x.png'), badge('sistemas', 'g2'), badge('arquitectura', 'g3')]
const render = (items = badgeItems(groups, careers, badges)) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(InsigniasView, { items })))

describe('the list of insignias', () => {
  it('is the general one first and then one per group of careers, in the order of the groups, with their careers', () => {
    const items = badgeItems(groups, careers, badges)
    expect(items.map((i) => i.key)).toEqual([GENERAL_BADGE, 'tronicas', 'sistemas', 'arquitectura'])
    expect(items[0]).toMatchObject({ general: true, group: null, careers: [] })
    expect(items[1].careers).toEqual(['Electrónica', 'Redes']) // alphabetical
    expect(items[3].careers).toEqual([]) // a new group has no careers yet
  })

  it('a group whose insignia is not in the database yet still shows (migration 0055 pending)', () => {
    const items = badgeItems(groups, careers, [])
    expect(items).toHaveLength(4)
    expect(items.every((i) => i.badge === null)).toBe(true)
    expect(render(items)).toContain('migración 0055')
  })

  it('there is no way to create an insignia: it appears with its group', () => {
    const src = read('src', 'pages', 'admin', 'Insignias.tsx')
    expect(src).not.toMatch(/Crear una insignia|Crear insignia|from\('badges'\)\.insert/)
    expect(read('src', 'lib', 'badges.ts')).not.toMatch(/\.insert\(/)
  })
})

describe('the Insignias screen', () => {
  it('one card per insignia: the general one and one per group, each with its careers and its own button to upload the picture', () => {
    const page = render()
    expect(page.match(/class="card badge-card/g)).toHaveLength(4)
    expect(page).toContain('Insignia general')
    expect(page).toContain('Las carreras que no son ingenierías')
    for (const n of ['Tronicas', 'Sistemas', 'Arquitectura']) expect(page).toContain(`<h2>${n}</h2>`)
    expect(page).toContain('2 carreras')
    expect(page).toContain('Sin carreras todavía')
    expect(page).toMatch(/>Electrónica<\/a><\/li>/) // each one a link to Inductores
    expect(page.match(/type="file"/g)).toHaveLength(4) // uploaded right in the card, not in the workshop
    expect(page).toContain('Cambiar imagen') // Tronicas has its picture
    expect(page).toContain('Subir imagen')
    expect(page).toContain('aria-label="Quitar la imagen de Tronicas"') // only the one that has a picture
    expect(page).not.toContain('aria-label="Quitar la imagen de Sistemas"')
    expect(page).not.toMatch(/href="\/admin\/sellos|Desactivar|Descripción/)
  })

  it('has no explanation text above the cards', () => {
    const page = render()
    expect(page).not.toMatch(/Una insignia por cada grupo de carreras y la general|Salen solas de los grupos|su imagen se sube en/)
    expect(read('src', 'index.css')).not.toContain('.badge-note')
  })

  it('the cards are three to a row and the same size', () => {
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.badge-grid \{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)[^}]*grid-auto-rows: 1fr/)
    expect(css).toMatch(/@media \(max-width: 1100px\) \{ \.badge-grid \{ grid-template-columns: repeat\(2/)
  })
})

describe('the text of each insignia (0073)', () => {
  it('each card of the five groups and the general one has «Editar texto», which opens a pop-up; saving goes to badges.passport_text', () => {
    const src = read('src', 'pages', 'admin', 'Insignias.tsx')
    expect(src).toMatch(/Editar texto/)
    expect(src).toMatch(/<InsigniaTextModal/)
    expect(src).toMatch(/<SealModal[^>]*eyebrow="Texto de la insignia"/)
    expect(src).toMatch(/Volver al texto de la app/)
    expect(src).toMatch(/textKeyOf\(item\) && \(/) // only the insignias the passport can draw
    const lib = read('src', 'lib', 'badges.ts')
    expect(lib).toMatch(/update\(\{ passport_text: value \}\)/)
    expect(lib).toMatch(/Falta aplicar la migración 0073/)
  })
  it('the passport reads the texts with the catalog and keeps working before the migration is applied', () => {
    const cat = read('src', 'lib', 'catalog.ts')
    expect(cat).toMatch(/select\('key, image_path, group_id, passport_text'\)/)
    expect(cat).toMatch(/setBadgeTexts\(badges\)/)
    expect(cat).toMatch(/select\('key, image_path, group_id'\)\) as unknown as typeof bd \/\/ before migration 0073/)
    expect(read('src', 'lib', 'badges.ts')).toMatch(/before migration 0073/)
  })
})

describe('the picture is the logo inside the medal', () => {
  it('the medal takes the picture in its enamel, in place of the drawing of the career, and an initial for a new group without one', () => {
    const medal = read('src', 'components', 'Insignia.tsx')
    expect(medal).toMatch(/\{picture \? \(/)
    expect(medal).toContain('<image href={picture}')
    expect(medal).toContain('preserveAspectRatio="xMidYMid slice"')
    expect(medal).toMatch(/EMBLEM\[career\]\(\)/) // the drawing stays for the five that have one, until a picture is uploaded
    const art = read('src', 'components', 'BadgeArt.tsx')
    expect(art).toMatch(/<MedallaBadge[^>]*picture=\{picture\}/) // never the raw picture: always inside the medal
    expect(art).not.toMatch(/<img/)
  })

  it('draws the medal of an insignia with the picture inside', () => {
    const html = (item: ReturnType<typeof badgeItems>[number]) => renderToStaticMarkup(createElement(BadgeArt, { item, size: 100 }))
    const items = badgeItems(groups, careers, [badge('general', null, 'badges/g.png'), badge('tronicas', 'g1'), badge('sistemas', 'g2'), badge('arquitectura', 'g3')])
    // (the pictures live in Supabase Storage, which a test does not have: a path that ships with the app stands in)
    const withPicture = badgeItems(groups, careers, [badge('general', null, '/pic.png'), badge('tronicas', 'g1', '/pic.png'), badge('sistemas', 'g2'), badge('arquitectura', 'g3')])
    expect(html(withPicture[0])).toContain('<image href="/pic.png"') // the general one
    expect(html(withPicture[1])).toContain('<image href="/pic.png"')
    expect(html(withPicture[1])).toContain('TRONICAS') // with the name of the group engraved
    expect(html(items[2])).not.toContain('<image') // the drawing the app has for Sistemas
    expect(html(items[2])).toContain('SISTEMAS')
    expect(html(items[3])).toMatch(/>A<\/text>/) // a new group: its initial
    expect(html(items[3])).toContain('ARQUITECTURA')
  })

  it('the medal of the passport also uses the picture of the insignia of its group, and the PDF embeds it', () => {
    expect(read('src', 'components', 'Insignia.tsx')).toMatch(/picture=\{badgePicture\(key\)\}/)
    expect(read('src', 'lib', 'catalog.ts')).toMatch(/setBadgePictures\(/)
    expect(read('src', 'lib', 'passportPdf.ts')).toContain('embedBadgePictures()')
    setBadgePictures([{ key: 'civil', image_path: 'badges/c.png' }, { key: 'biomec', image_path: null }], (p) => `https://x.test/${p}`)
    expect(badgePicture('civil')).toBe('https://x.test/badges/c.png')
    expect(badgePicture('biomec')).toBeNull()
    expect(badgePicture('nadie')).toBeNull()
    setBadgePictures([], () => null)
  })
})

describe('the insignias are not managed in the seal workshop', () => {
  it('there is no section for them in Sellos: the picture is uploaded in Insignias', () => {
    expect(SECTIONS.map((s) => s.kind)).not.toContain('badge')
    expect(read('src', 'pages', 'admin', 'Sellos.tsx')).not.toMatch(/BadgesSection|kind === 'badge'/)
    expect(fs.existsSync(path.join(__dirname, '..', '..', 'src', 'components', 'BadgesSection.tsx'))).toBe(false)
  })

  it('accepts a PNG, JPG or WebP of up to 2 MB', () => {
    expect(badgeImageProblem({ type: 'image/png', size: 1000 })).toBeNull()
    expect(badgeImageProblem({ type: 'image/webp', size: 2 * 1024 * 1024 })).toBeNull()
    expect(badgeImageProblem({ type: 'image/gif', size: 1000 })).toMatch(/PNG, JPG o WebP/)
    expect(badgeImageProblem({ type: 'image/png', size: 2 * 1024 * 1024 + 1 })).toMatch(/2 MB/)
  })
})
