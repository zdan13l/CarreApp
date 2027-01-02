import { describe, expect, it } from 'vitest'
import { letterSheets } from '../../src/lib/passportPdf'

// A long letter is shared out in the sheets of the PDF: nothing is cut and the signature never goes on a sheet alone.
describe('the sheets of a long letter', () => {
  const rows = (n: number) => Array.from({ length: n }, (_, i) => `r${i}`)

  it('keeps a short letter on one sheet', () => {
    expect(letterSheets(rows(13))).toEqual([rows(13)])
  })

  it.each([14, 20, 21, 44, 45, 80, 200])('loses no row of %i', (n) => {
    const sheets = letterSheets(rows(n))
    expect(sheets.flat()).toEqual(rows(n))
    sheets.slice(0, -1).forEach((s, i) => expect(s.length).toBeLessThanOrEqual(i === 0 ? 20 : 30))
    expect(sheets[sheets.length - 1].length).toBeLessThanOrEqual(sheets.length === 1 ? 13 : 24)
    expect(sheets[sheets.length - 1].length).toBeGreaterThanOrEqual(3)
  })

  it('does not start a sheet with the empty line between two paragraphs', () => {
    const text = [...rows(20), '', ...rows(5)]
    expect(letterSheets(text)[1][0]).toBe('r0')
  })
})
