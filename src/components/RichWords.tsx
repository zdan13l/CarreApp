import { parseRich } from '../lib/richText'

/** The words of a letter with their bold, italic and underline. */
export default function RichWords({ text }: { text: string }) {
  return parseRich(text).map((run, n) => {
    let piece = <>{run.text}</>
    if (run.u) piece = <u>{piece}</u>
    if (run.i) piece = <em>{piece}</em>
    if (run.b) piece = <strong>{piece}</strong>
    return <span key={n}>{piece}</span>
  })
}
