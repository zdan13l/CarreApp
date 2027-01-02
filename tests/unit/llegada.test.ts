// The arrival of the closing page: what it can say, the words of the score, the route through the bases and the seal of the neos.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ArrivalMedal, ArrivalRoute, NeosSeal } from '../../src/components/Arrival'
import { arcLetters, arrivalOf, baseLines, podiumMetal, podiumSteps, routeLayout, serviceOf, tallyText, walkedStops, type ArrivalMatch } from '../../src/lib/arrival'

const match = (round: number, outcome: ArrivalMatch['outcome']): ArrivalMatch => ({ round, base: `Base ${round}`, rival: 'Fénix', outcome })

describe('the arrival of an induction', () => {
  it('announces only what the database announced', () => {
    const results = [{ record_id: 'a', announced: true, place: 2 }, { record_id: 'b', announced: false }]
    expect(arrivalOf(results, 'a', false).state).toBe('announced')
    expect(arrivalOf(results, 'b', false).state).toBe('pending')
    expect(arrivalOf(results, 'c', true).state).toBe('none') // an induction with no Carrera of its own
  })

  it('before the migration the running induction waits for them and the others just close', () => {
    expect([arrivalOf(null, 'a', true).state, arrivalOf(undefined, 'a', false).state]).toEqual(['pending', 'none'])
  })

  it('counts won, lost and tied matches in words', () => {
    expect(tallyText([match(1, 'won'), match(2, 'won'), match(3, 'lost')])).toBe('2 ganados · 1 perdido')
    expect(tallyText([match(1, 'draw')])).toBe('0 ganados · 0 perdidos · 1 empate')
  })

  it('lays the route in rows that snake, four to a row, with names up to twelve bases', () => {
    const eight = routeLayout(8)
    expect([eight.points.length, eight.named]).toEqual([8, true])
    expect(eight.points[4].x).toBe(eight.points[3].x) // the second row starts under the end of the first
    expect(eight.points[5].x).toBeLessThan(eight.points[4].x) // and comes back
    expect(routeLayout(11).points.at(-1)!.y).toBeGreaterThan(eight.points.at(-1)!.y)
    const many = routeLayout(15)
    expect(many.named).toBe(false)
    expect(new Set(many.points.map((p) => `${p.x},${p.y}`)).size).toBe(15)
    expect(routeLayout(1).points).toEqual([{ x: 150, y: 21 }])
  })

  it('writes a base name in at most two short lines', () => {
    expect(baseLines('Atrio')).toEqual(['Atrio'])
    expect(baseLines('Parque Central')).toEqual(['Parque', 'Central'])
    expect(baseLines('Edificio de Ingeniería')).toEqual(['Edificio de', 'Ingeniería'])
    const long = baseLines('Plazoleta de los Fundadores del Norte')
    expect(long).toHaveLength(2)
    expect(long[1]).toMatch(/…$/)
    expect(long.every((line) => line.length <= 11)).toBe(true)
  })

  it('takes the route of a secret Carrera from the stamps of the bases walked, without who won', () => {
    const stamps = [
      { record_id: 'r', kind: 'visited', base_name: 'Biblioteca', round_number: 2 },
      { record_id: 'r', kind: 'visited', base_name: 'Atrio', round_number: 1 },
      { record_id: 'r', kind: 'hosted', base_name: 'Mirador', round_number: 1 },
      { record_id: 'other', kind: 'visited', base_name: 'Capilla', round_number: 1 },
    ]
    expect(walkedStops(stamps, 'r')).toEqual([{ round: 1, base: 'Atrio' }, { round: 2, base: 'Biblioteca' }])
    const svg = renderToStaticMarkup(createElement(ArrivalRoute, { stops: walkedStops(stamps, 'r') }))
    expect(svg).toContain('>Biblioteca<')
    expect(svg).not.toMatch(/✓|×|--ok|--danger/)
  })

  it('draws the place on the medal, or a question mark while it is a secret, and marks each base won or lost', () => {
    expect(renderToStaticMarkup(createElement(ArrivalMedal, { place: 3, teams: 12 }))).toContain('>3.º<')
    expect(renderToStaticMarkup(createElement(ArrivalMedal, { place: null }))).toContain('Puesto por anunciar')
    const route = renderToStaticMarkup(createElement(ArrivalRoute, { stops: [match(1, 'won'), match(2, 'lost')] }))
    expect(route).toContain('✓')
    expect(route).toContain('×')
  })

  it('stamps what matters most on a round seal', () => {
    const seal = renderToStaticMarkup(createElement(NeosSeal, {}))
    // letter by letter: a textPath loses on an iPhone whatever does not fit its path
    expect([...seal.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1]).join('')).toBe('LOIMPORTANTEESSERVIRLEALOSNEOS')
    expect(seal).not.toContain('textPath')
    const top = arcLetters('LO NEOS', { radius: 52, spread: 180 })
    expect(top.map((l) => l.char).join('')).toBe('LONEOS')
    expect(top[0].x).toBeLessThan(75)
    expect(top.at(-1)!.x).toBeGreaterThan(75)
    for (const l of top) expect(Math.hypot(l.x - 75, l.y - 75)).toBeCloseTo(52, 1)
    expect(arcLetters('NEOS', { radius: 62, spread: 90, bottom: true }).every((l) => l.y > 75)).toBe(true)
  })

  it('strikes the medal of the second place in silver and of the third in bronze, and keeps the gold for the rest', () => {
    expect([1, 2, 3, 4, 12, null].map(podiumMetal)).toEqual(['gold', 'silver', 'bronze', 'gold', 'gold', 'gold'])
    const medal = (place: number) => renderToStaticMarkup(createElement(ArrivalMedal, { place, teams: 12 }))
    expect(medal(2)).toContain('--silver-a')
    expect(medal(3)).toContain('--bronze-a')
    expect(medal(1)).not.toMatch(/--silver|--bronze/)
    expect(medal(7)).not.toMatch(/--silver|--bronze/)
  })

  it('puts the groups that tie on the same step of the podium', () => {
    expect(podiumSteps([{ place: 3, team: 'C' }, { place: 1, team: 'A' }, { place: 1, team: 'B' }])).toEqual([{ place: 1, teams: ['A', 'B'] }, { place: 3, teams: ['C'] }])
    expect(podiumSteps(undefined)).toEqual([])
  })

  it('counts for a base the groups it received and for the coordi the groups of the Carrera', () => {
    const stamps = [1, 2, 3].map((round_number) => ({ record_id: 'b', kind: 'hosted', base_name: 'Atrio', round_number }))
    const pending = { state: 'pending' as const }
    const base = serviceOf('base', pending, stamps, 'b', null, '2710')!
    expect([base.face.big, base.title, base.rounds]).toEqual(['6', 'Base Atrio', [1, 2, 3]])
    expect(serviceOf('base', pending, [], 'b', 'Base Norte', '2710')).toMatchObject({ title: 'Base Norte', face: { top: 'TU BASE' }, rounds: [] })
    expect(serviceOf('base', pending, [], 'b', null, '2710')).toBeNull() // not placed in any base
    expect(serviceOf('coordinator', pending, [], 'c', null, '2710')!.face).toEqual({ top: 'COORDINASTE', big: '2710', bottom: 'INDUCCIÓN' })
    const announced = { state: 'announced' as const, result: { record_id: 'c', announced: true, teams: 12 } }
    expect(serviceOf('coordinator', announced, [], 'c', null, '2710')!.face.big).toBe('12')
    expect(serviceOf('runner', pending, stamps, 'b', 'Atrio', '2710')).toBeNull()
    expect(renderToStaticMarkup(createElement(ArrivalMedal, { place: null, face: base.face }))).toContain('RECIBISTE 6 GRUPOS')
  })
})
