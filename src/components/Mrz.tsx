import { mrzLines } from '../lib/stamp'

// The runs of «<» are the filler of a machine-readable zone: they are drawn fainter so the words stand out and the lines do not look crammed.
const dim = (line: string) => line.split(/(<+)/).map((part, i) => (part.startsWith('<') ? <i key={i}>{part}</i> : part))

// The two lines at the foot of a passport page. Decorative, but built from real data (group, stamps, rounds).
export default function Mrz({ team, stamps, rounds, lines }: { team?: string; stamps?: number; rounds?: number; lines?: [string, string] }) {
  const [a, b] = lines ?? mrzLines(team ?? '', stamps ?? 0, rounds ?? 0)
  return (
    <p className="mrz" aria-hidden="true">
      {dim(a)}
      <br />
      {dim(b)}
    </p>
  )
}
