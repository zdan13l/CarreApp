import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { subthemeMedalFile, subthemeSymbolFile, subthemeWaxFile } from '../../src/components/MythologySeal'
import { THEMES } from '../../src/lib/themes'

const FIVE = ['nordica', 'griega', 'mexicana', 'china', 'egipcia']

describe('the medals of the subthemes of Mitologías', () => {
  it('each of the five has its picture, in the public folder', () => {
    for (const key of FIVE) {
      expect(subthemeMedalFile('mitologias', key)).toBe(`subtemas/${key}.webp`)
      expect(fs.existsSync(path.resolve(__dirname, '../../public/sellos/subtemas', `${key}.webp`)), key).toBe(true)
    }
  })

  it('also for the copy a carrera keeps of the theme, and never once the name painted on it no longer is the subtheme name', () => {
    const own = { ...THEMES.mitologias, key: 'c2710-medals', templateOf: 'mitologias' }
    THEMES[own.key] = own
    expect(subthemeMedalFile(own.key, 'griega')).toBe('subtemas/griega.webp')
    THEMES[own.key] = { ...own, cultures: own.cultures.map((c) => (c.key === 'griega' ? { ...c, name: 'Romana' } : c)) }
    expect(subthemeMedalFile(own.key, 'griega')).toBeNull()
    expect(subthemeSymbolFile(own.key, 'griega')).toBeNull() // no medal, no watermark either
    expect(subthemeSymbolFile(own.key, 'china')).toBe('subtemas/simbolo-china.webp')
    expect(subthemeMedalFile(own.key, 'maya')).toBeNull()
    delete THEMES[own.key]
  })

  it('the wax of the letters takes the symbol of each, and a simpler drawing where its engraving cannot be read that small', () => {
    for (const key of FIVE) {
      const file = subthemeWaxFile('mitologias', key)!
      expect(file).toBe(key === 'mexicana' ? 'subtemas/lacre-mexicana.svg' : `subtemas/simbolo-${key}.webp`)
      expect(fs.existsSync(path.resolve(__dirname, '../../public/sellos', file)), key).toBe(true)
    }
    expect(subthemeWaxFile('mitologias', 'maya')).toBeNull()
  })

  it('and none for another theme', () => {
    const other = Object.keys(THEMES).find((key) => key !== 'mitologias')
    if (other) expect(subthemeMedalFile(other, 'nordica')).toBeNull()
  })
})
