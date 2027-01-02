// Bold, italic and underline in the letters of the passport. A letter is still plain text in the database, with the marks [b] [i] [u] around
// what has a format, so what was written before reads the same. This turns that text into pieces (for the screen and the PDF) and back.
export interface Run {
  text: string // may hold line breaks
  b?: boolean
  i?: boolean
  u?: boolean
}

export type Style = 'b' | 'i' | 'u'
const STYLES: Style[] = ['b', 'i', 'u']
const MARK = /\[(\/?)([biu])\]/g

export function parseRich(s: string): Run[] {
  const runs: Run[] = []
  const on = { b: false, i: false, u: false }
  let last = 0
  const push = (end: number) => {
    if (end > last) runs.push({ text: s.slice(last, end), ...on })
  }
  for (const m of s.matchAll(MARK)) {
    push(m.index)
    on[m[2] as Style] = !m[1]
    last = m.index + m[0].length
  }
  push(s.length)
  return runs
}

/** The words without their marks. */
export const plainText = (s: string) => s.replace(MARK, '')

/** Back to the text that is saved: a mark only where a format starts or ends. */
export function encodeRich(runs: Run[]): string {
  const on = { b: false, i: false, u: false }
  let out = ''
  for (const run of runs) {
    if (!run.text) continue
    for (const s of [...STYLES].reverse()) if (on[s] && !run[s]) out += `[/${s}]`
    for (const s of STYLES) if (!on[s] && run[s]) out += `[${s}]`
    for (const s of STYLES) on[s] = Boolean(run[s])
    out += run.text
  }
  for (const s of [...STYLES].reverse()) if (on[s]) out += `[/${s}]`
  return out
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** What the editor starts with. */
export function richHtml(s: string): string {
  const html = parseRich(s)
    .map((run) => STYLES.reduce((inner, style) => (run[style] ? `<${style}>${inner}</${style}>` : inner), escapeHtml(run.text).replace(/\n/g, '<br>')))
    .join('')
  return plainText(s).endsWith('\n') ? `${html}<br>` : html
}

// just what is read of the nodes of the editor (so it can be tested without a browser)
export interface EditorNode {
  nodeType: number
  nodeName: string
  textContent: string | null
  childNodes: ArrayLike<EditorNode>
  style?: { fontWeight?: string; fontStyle?: string; textDecoration?: string; textDecorationLine?: string }
}

type On = { b: boolean; i: boolean; u: boolean }

// what the tag and the inline style of an element do to the format: browsers write either of them
function formatOf(node: EditorNode, on: On): On {
  const name = node.nodeName.toUpperCase()
  const next = { b: on.b || name === 'B' || name === 'STRONG', i: on.i || name === 'I' || name === 'EM', u: on.u || name === 'U' }
  const weight = node.style?.fontWeight
  if (weight) next.b = weight === 'bold' || weight === 'bolder' || Number(weight) >= 600
  if (node.style?.fontStyle) next.i = node.style.fontStyle !== 'normal'
  const line = node.style?.textDecorationLine || node.style?.textDecoration
  if (line) next.u = line.includes('underline')
  return next
}

/** What the editor holds, as the text that is saved. Lines come as <br>, as line breaks or as one block per line. */
export function fromDom(root: EditorNode): string {
  const runs: Run[] = []
  let closedBlock = false
  const endsLine = () => !runs.length || runs[runs.length - 1].text.endsWith('\n')
  const add = (text: string, on: On) => {
    if (!text) return
    if (closedBlock && !endsLine()) runs.push({ text: '\n' })
    closedBlock = false
    runs.push({ text, ...on })
  }
  const walk = (node: EditorNode, on: On) => {
    if (node.nodeType === 3) return add((node.textContent ?? '').replace(/\u00a0/g, ' '), on)
    if (node.nodeType !== 1) return
    const name = node.nodeName.toUpperCase()
    if (name === 'BR') return add('\n', on)
    const block = name === 'DIV' || name === 'P' || name === 'LI'
    if (block && !endsLine()) runs.push({ text: '\n' })
    if (block) closedBlock = false
    const next = formatOf(node, on)
    for (const child of Array.from(node.childNodes)) walk(child, next)
    if (block) closedBlock = true
  }
  for (const child of Array.from(root.childNodes)) walk(child, { b: false, i: false, u: false })
  // the browser keeps a line break at the end to place the caret: it is not part of the letter
  for (let i = runs.length - 1; i >= 0; i--) {
    runs[i].text = runs[i].text.replace(/\n+$/, '')
    if (runs[i].text) break
  }
  return encodeRich(runs)
}
