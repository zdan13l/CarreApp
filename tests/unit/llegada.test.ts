// The arrival of the closing page: what it can say, the words of the score and the little map of the matches.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ArrivalMap, ArrivalMedal } from '../../src/components/Arrival'
import { arrivalOf, mapLayout, shortBase, tallyText, type ArrivalMatch } from '../../src/lib/arrival'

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

  it('maps every match and the finish line, with names only when they fit', () => {
    const six = mapLayout(6)
    expect([six.points.length, six.named]).toEqual([7, true])
    expect(six.points[4].x).toBeGreaterThan(six.points[5].x) // the second row comes back
    const many = mapLayout(15)
    expect([many.points.length, many.named]).toEqual([16, false])
    expect(new Set(many.points.map((p) => `${p.x},${p.y}`)).size).toBe(16)
    expect(shortBase('Edificio de Ingeniería')).toBe('Edificio d…')
  })

  it('draws the place on the medal, or a question mark while it is a secret', () => {
    expect(renderToStaticMarkup(createElement(ArrivalMedal, { place: 3, teams: 12 }))).toContain('>3.º<')
    expect(renderToStaticMarkup(createElement(ArrivalMedal, { place: null }))).toContain('POR ANUNCIAR')
    const map = renderToStaticMarkup(createElement(ArrivalMap, { matches: [match(1, 'won'), match(2, 'lost')], ink: 'red' }))
    expect(map).toContain('Base 1')
    expect(map).toContain('META')
  })
})
