import { describe, expect, it } from 'vitest'
import { richRows, richRowSvg, roughMeasure } from '../../src/lib/richPdf'
import { encodeRich, fromDom, parseRich, plainText, richHtml, type EditorNode } from '../../src/lib/richText'

// Bold, italic and underline in the letters: the saved text, what the editor holds and the lines of the PDF.
const text = (s: string): EditorNode => ({ nodeType: 3, nodeName: '#text', textContent: s, childNodes: [] })
const el = (nodeName: string, childNodes: EditorNode[] = [], style?: EditorNode['style']): EditorNode => ({ nodeType: 1, nodeName, textContent: null, childNodes, style })

describe('the saved text', () => {
  it('reads what was written before as it was', () => {
    expect(parseRich('Hola *a* todos_los 2 [1]')).toEqual([{ text: 'Hola *a* todos_los 2 [1]', b: false, i: false, u: false }])
  })

  it('goes to pieces and back, also when two formats cross', () => {
    const saved = 'Uno [b]dos [i]tres[/b] cuatro[/i] [u]cinco[/u]'
    expect(plainText(saved)).toBe('Uno dos tres cuatro cinco')
    expect(encodeRich(parseRich(saved))).toBe(saved)
  })

  it('draws the editor with tags and never with the HTML someone typed', () => {
    expect(richHtml('[b]a[/b]\n<img src=x>')).toBe('<b>a</b><br>&lt;img src=x&gt;')
  })
})

describe('what the editor holds', () => {
  it('saves the format of the tags and of the inline styles', () => {
    const root = el('DIV', [text('Uno '), el('B', [text('dos '), el('SPAN', [text('tres')], { fontWeight: 'normal' })]), el('I', [el('U', [text(' cuatro')])])])
    expect(fromDom(root)).toBe('Uno [b]dos [/b]tres[i][u] cuatro[/u][/i]')
  })

  it('keeps one line break per line, however the browser made it', () => {
    expect(fromDom(el('DIV', [text('a'), el('DIV', [el('BR')]), el('DIV', [text('b')])]))).toBe('a\n\nb')
    expect(fromDom(el('DIV', [el('DIV', [text('a')]), el('DIV', [text('b')]), text('c')]))).toBe('a\nb\nc')
    expect(fromDom(el('DIV', [text('a'), el('BR'), el('BR'), text('b'), el('BR')]))).toBe('a\n\nb')
    expect(fromDom(el('DIV', [el('BR')]))).toBe('')
  })

  it('turns the hard spaces of the browser into spaces', () => {
    expect(fromDom(el('DIV', [text('a\u00a0\u00a0b')]))).toBe('a  b')
  })
})

describe('the lines of a letter in the PDF', () => {
  const message = `${'palabra '.repeat(30)}[b]fuerte[/b] [u]dos palabras[/u]\n\nfin`

  it('fills each line, and leaves the last one of a paragraph as it is', () => {
    const rows = richRows(message, 488, roughMeasure)
    expect(rows.length).toBeGreaterThan(4)
    expect(richRowSvg(rows[0], 56, 100, 488, roughMeasure, 'black')).toMatch(/word-spacing="(?!0\.00)[0-9.]+"/)
    expect(richRowSvg(rows[rows.length - 1], 56, 100, 488, roughMeasure, 'black')).toContain('word-spacing="0.00"')
    expect(rows[rows.length - 2].words).toEqual([]) // the empty line between the paragraphs
  })

  it('prints the bold, and draws one line under the words underlined together', () => {
    const drawn = richRows(message, 2000, roughMeasure).map((r) => richRowSvg(r, 56, 100, 2000, roughMeasure, 'black')).join('')
    expect(drawn).toContain('<tspan font-weight="800">fuerte</tspan>')
    expect(drawn).toContain('dos palabras')
    expect(drawn.match(/<path /g)).toHaveLength(1)
    expect(drawn).not.toContain('[b]')
  })
})
