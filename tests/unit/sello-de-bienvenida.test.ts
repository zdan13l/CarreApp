import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import EntryMedal from '../../src/components/EntryMedal'

const draw = (culture: 'nordica' | 'griega' | 'mexicana' | 'china' | 'egipcia', theme = 'mitologias') =>
  renderToStaticMarkup(createElement(EntryMedal, { culture, theme, term: '2710' }))

describe('the welcome medal, the first stamp of a passport', () => {
  it('carries the symbol of each subtheme and the induction', () => {
    for (const culture of ['nordica', 'griega', 'mexicana', 'china', 'egipcia'] as const) {
      const html = draw(culture)
      expect(html).toContain(`simbolo-${culture}.webp`)
      expect(html).toContain('BIENVENIDA A LA INDUCCIÓN')
      expect(html).toContain('PUJ · 2710')
    }
  })

  it('draws the culture itself in a theme without symbols', () => {
    const html = draw('nordica', 'una-tematica-nueva')
    expect(html).not.toContain('simbolo-')
    expect(html).toContain('seal-emblem')
    expect(html).toContain('PUJ · 2710')
  })
})
