import { careerKey } from '../../src/components/CareerEmblem'
// The medals of a person: the one of their career and, in a double program, the one of the other career (generic when it is not an engineering).
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Insignia from '../../src/components/Insignia'
import { careerPlate, medalsOf } from '../../src/lib/careers'

describe('the medals of a person', () => {
  it('one career, one medal; no career, none', () => {
    expect(medalsOf('Ingeniería de Sistemas')).toEqual([{ career: 'Ingeniería de Sistemas', other: false }])
    expect(medalsOf('Ingeniería de Sistemas', '')).toHaveLength(1)
    expect(medalsOf('', null)).toEqual([])
  })
  it('another engineering brings its own medal', () => {
    expect(medalsOf('Ingeniería de Sistemas', 'Ingeniería Industrial')).toEqual([
      { career: 'Ingeniería de Sistemas', other: false },
      { career: 'Ingeniería Industrial', other: true },
    ])
  })
  it('two careers of the same group of careers share a medal, which is shown once', () => {
    expect(medalsOf('Mecatrónica', 'Ingeniería Electrónica')).toEqual([{ career: 'Mecatrónica', other: false }])
  })
  it('a career that is not an engineering is the other medal, the generic one', () => {
    expect(medalsOf('Ingeniería Civil', 'Derecho')).toEqual([
      { career: 'Ingeniería Civil', other: false },
      { career: 'Derecho', other: true },
    ])
  })
})

describe('the generic medal', () => {
  it('has the name of the career engraved and nothing else in the ring', () => {
    const html = renderToStaticMarkup(createElement(Insignia, { career: 'Derecho', other: true, size: 120 }))
    expect(html).toContain('Insignia de DERECHO')
    expect(html).toContain('>DERECHO<')
    expect(html).not.toContain('JAVERIANA')
  })
  it('an engineering keeps its medal also as the other career', () => {
    const html = renderToStaticMarkup(createElement(Insignia, { career: 'Ingeniería Industrial', other: true, size: 120 }))
    expect(html).toContain('>INDUSTRIAL<')
    expect(html).not.toContain('JAVERIANA')
  })
  it('a long name shrinks to fit the ring and a very long one is cut', () => {
    const long = renderToStaticMarkup(createElement(Insignia, { career: 'Administración de Empresas y Negocios Internacionales', other: true }))
    expect(long).toContain('…')
    expect(long).toMatch(/font-size="7\.4"/)
  })
  it('without «other» an unknown career keeps the plate of the identity page', () => {
    const html = renderToStaticMarkup(createElement(Insignia, { career: 'Derecho', size: 120 }))
    expect(html).not.toContain('Insignia de DERECHO')
  })
})

describe('a career that only sounds like an engineering', () => {
  it('«Diseño Industrial» gets the generic medal, and the engineering keeps its own', () => {
    expect(careerKey('Diseño Industrial')).toBe('general')
    for (const name of ['Industrial', 'Ingeniería Industrial', 'Ingenieria en Industrial']) expect(careerKey(name), name).toBe('industrial')
    expect(medalsOf('Ingeniería Industrial', 'Diseño Industrial').map((m) => m.career)).toEqual(['Ingeniería Industrial', 'Diseño Industrial'])
  })
  it('the plate under a medal says what it is and the name without «Ingeniería»', () => {
    expect(careerPlate('Ingeniería de Sistemas')).toEqual({ kind: 'Ingeniería', name: 'Sistemas' })
    expect(careerPlate('Diseño Industrial')).toEqual({ kind: 'Carrera', name: 'Diseño Industrial' })
  })
})
