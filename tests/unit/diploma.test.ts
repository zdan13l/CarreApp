import { describe, expect, it } from 'vitest'
import { diplomaName } from '../../src/lib/insigniaTexts'

describe('the name the insignia diploma is conferred to', () => {
  it('is the first name and the first surname', () => {
    expect(diplomaName('Daniel Arturo Rodríguez Peña')).toBe('Daniel Rodríguez')
    expect(diplomaName('Ana Pardo Ruiz')).toBe('Ana Ruiz')
    expect(diplomaName('  María   Muñoz ')).toBe('María Muñoz')
    expect(diplomaName('Sara')).toBe('Sara')
    expect(diplomaName('')).toBe('')
  })
})
