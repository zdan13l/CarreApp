// The words of a letter in the PDF: broken into lines by their width, justified and with their bold, italic and underline. The PDF is drawn as
// SVG, which neither wraps nor justifies by itself, so both are worked out here. A line stays one <text> (its words can still be searched); the
// justification goes in its word spacing and the underline is drawn as a line.
import { parseRich, type Run } from './richText'

/** The width of some words at the size of the letter (15 px). */
export type Measure = (text: string, bold: boolean, italic: boolean) => number

export interface Row {
  words: Run[][] // each word in the pieces its format cuts it into; none is the empty line between paragraphs
  last: boolean // the last line of its paragraph is not justified
}

/** For where there is no canvas (the tests): roughly the widths of the font. */
export const roughMeasure: Measure = (text, bold) =>
  [...text].reduce((n, c) => n + (c === ' ' ? 3.6 : /[il.,:;!|'j]/.test(c) ? 3.8 : /[mwMW]/.test(c) ? 11.8 : /[A-ZÁÉÍÓÚÑ]/.test(c) ? 10 : 7.6), 0) * (bold ? 1.07 : 1)

const widthOf = (word: Run[], measure: Measure) => word.reduce((n, p) => n + measure(p.text, Boolean(p.b), Boolean(p.i)), 0)

export function richRows(message: string, width: number, measure: Measure): Row[] {
  const paragraphs: Run[][][] = [[]]
  let word: Run[] = []
  const close = () => {
    if (word.length) paragraphs[paragraphs.length - 1].push(word)
    word = []
  }
  for (const run of parseRich(message)) {
    for (const part of run.text.split(/(\s)/)) {
      if (!part) continue
      if (part === '\n') {
        close()
        paragraphs.push([])
      } else if (/\s/.test(part)) close()
      else word.push({ ...run, text: part })
    }
  }
  close()
  const space = measure(' ', false, false)
  return paragraphs.flatMap((words) => {
    if (!words.length) return [{ words: [], last: true }]
    const rows: Row[] = []
    let row: Run[][] = []
    let used = 0
    for (const next of words) {
      const need = widthOf(next, measure)
      if (row.length && used + space + need > width) {
        rows.push({ words: row, last: false })
        row = []
        used = 0
      }
      used += (row.length ? space : 0) + need
      row.push(next)
    }
    return [...rows, { words: row, last: true }]
  })
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const marked = (p: Run) => {
  const attrs = `${p.b ? ' font-weight="800"' : ''}${p.i ? ' font-style="italic"' : ''}`
  return attrs ? `<tspan${attrs}>${escape(p.text)}</tspan>` : escape(p.text)
}

/** One line of a letter, from x and across `width`, on the baseline y. */
export function richRowSvg(row: Row, x: number, y: number, width: number, measure: Measure, fill: string, italic = false): string {
  if (!row.words.length) return ''
  const space = measure(' ', false, false)
  const gaps = row.words.length - 1
  const natural = row.words.reduce((n, w) => n + widthOf(w, measure), gaps * space)
  const spread = !row.last && gaps ? (width - natural) / gaps : 0
  const stretch = spread > space * 5 ? 0 : spread // a line with very few words is left as it is, not torn apart
  const lines: { from: number; to: number }[] = []
  let cursor = x
  let open = false // the piece before was underlined: the line goes on, also across the space
  row.words.forEach((word, i) => {
    if (i) cursor += space + stretch
    for (const p of word) {
      const end = cursor + measure(p.text, Boolean(p.b), Boolean(p.i))
      if (p.u && open) lines[lines.length - 1].to = end
      else if (p.u) lines.push({ from: cursor, to: end })
      open = Boolean(p.u)
      cursor = end
    }
  })
  const words = row.words.map((w) => w.map(marked).join('')).join(' ')
  return `<text x="${x}" y="${y}" font-size="15" font-weight="500" fill="${fill}" word-spacing="${stretch.toFixed(2)}"${italic ? ' font-style="italic"' : ''}>${words}</text>${lines.map((l) => `<path d="M${l.from.toFixed(1)} ${y + 3}H${l.to.toFixed(1)}" stroke="${fill}" stroke-width="1"/>`).join('')}`
}
