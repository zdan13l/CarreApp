import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isMythology, setThemes, themeOf } from '../../src/lib/themes'

// A carrera keeps its OWN copy of its theme (0037): the 2710 is «c2710», a copy of «mitologias», so the key alone does not say it.
describe('the theme of Mitologías', () => {
  it('is recognised in the copy a carrera keeps, not only in the template', () => {
    const row = (key: string, template_of: string | null) => ({ key, name: key, is_global: false, term_id: template_of ? 't1' : null, template_of })
    setThemes({ themes: [row('mitologias', null), row('c2710', 'mitologias'), row('carrera-de-prueba', 'carrera-de-prueba')], cultures: [], groups: [], careers: [], groupCultures: [] })
    expect(isMythology(themeOf('mitologias'))).toBe(true)
    expect(isMythology(themeOf('c2710'))).toBe(true)
    expect(isMythology(themeOf('carrera-de-prueba'))).toBe(false)
    expect(isMythology(themeOf('unknown'))).toBe(false)
  })

  it('is what the passport and the PDF ask before printing its seal', () => {
    for (const file of ['src/components/MemberPassport.tsx', 'src/lib/passportPdf.ts']) {
      const code = readFileSync(file, 'utf8')
      expect(code, file).toContain('isMythology(')
      expect(code, file).not.toMatch(/\.key === 'mitologias'/)
    }
    expect(readFileSync('src/lib/catalog.ts', 'utf8')).toMatch(/from\('themes'\)\.select\('[^']*template_of/)
  })
})
