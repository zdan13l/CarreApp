import { useId, type CSSProperties } from 'react'
import { committeeOf, type Committee } from '../lib/committees'
import { stampArtOf, type StampArt } from '../lib/committeeStamps'
import type { Milestone, MilestoneFamily, MilestoneKey } from '../lib/milestones'
import { Drawing } from './CommitteeStamps'
import { MILESTONE_ART } from './MilestoneArt'

// A milestone as a rubber stamp on the suitcase: each family has its shape, each milestone its ink and its engraved drawing, on a patch of paper
// so the straps never cross it. Who coordinated gets a golden medal instead, with the logo of their committee. What has not been earned is only
// its dashed outline with the drawing faint. The same SVG for the screen and the PDF, so it uses no color literals.

const closed = (points: [number, number][]) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
const round = (count: number, radius: (i: number) => number) =>
  closed(Array.from({ length: count }, (_, i): [number, number] => [radius(i) * Math.cos((i * 2 * Math.PI) / count - Math.PI / 2), radius(i) * Math.sin((i * 2 * Math.PI) / count - Math.PI / 2)]))
const at = (radius: number, angle: number) => `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`
const circle = (r: number) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`

// the shapes, around the middle of a box from -50 to 50
const SHAPES: Record<MilestoneFamily, string> = {
  journey: circle(48),
  role: 'M0-49L43-34V2C43 27 24 42 0 50C-24 42-43 27-43 2V-34Z',
  lead: circle(48),
  committees: 'M0-50L43-25V25L0 50L-43 25V-25Z',
  glory: `M45 0${Array.from({ length: 18 }, (_, i) => `Q${at(53, ((i + 0.5) * Math.PI) / 9)} ${at(45, ((i + 1) * Math.PI) / 9)}`).join('')}Z`,
  passport: 'M-21-48H21L48-21V21L21 48H-21L-48 21V-21Z',
  // a stamp somebody took a bite out of
  flops: 'M22.5-42.4A8 8 0 0 0 26-30A8 8 0 0 0 33.5-22A8.5 8.5 0 0 0 45.7-14.8A48 48 0 1 1 22.5-42.4Z',
  memory: 'M-34-46H34Q46-46 46-34V34Q46 46 34 46H-34Q-46 46-46 34V-34Q-46-46-34-46Z',
}
const ROSETTE = round(64, (i) => (i % 2 ? 46 : 50))
const CROWN = 'M-17 -60L-21 -81L-9 -71L0 -87L9 -71L21 -81L17 -60Z'

type Ink = 'blue' | 'green' | 'purple' | 'red' | 'teal' | 'wine' | 'amber' | 'navy'
const INK_OF: Partial<Record<MilestoneKey, Ink>> = {
  vest: 'blue', hoodie: 'purple', traveller: 'teal', legend: 'amber', ancestor: 'navy',
  runner: 'red', base: 'green', bothsides: 'teal', judge: 'navy', fullhouse: 'wine',
  chameleon: 'green', allsix: 'navy', doubleshift: 'purple',
  firstwin: 'amber', streak: 'red', podium: 'navy', champion: 'amber', barra: 'red', pregunta: 'blue', minijuego: 'purple', sweep: 'teal', comeback: 'wine', punctual: 'green',
  express: 'teal', stayed: 'green', woken: 'blue', intense: 'red', var: 'purple', doubleu: 'navy', fourth: 'wine', firstloss: 'blue', jinxed: 'navy', bottom: 'green', lostbarra: 'red', lostpregunta: 'purple', lostminijuego: 'wine', swept: 'teal', late: 'amber',
  stamps: 'wine', stamps25: 'blue', explorer: 'green', stamps50: 'purple',
  letter: 'red', capsule: 'teal', company: 'blue', crowd: 'wine', reunion: 'purple',
}

/** The name cut into lines that fit inside a stamp: two at most, so a long one gets one letter more per line. */
export function stickerLines(name: string, max = 10): string[] {
  const out: string[] = []
  for (const word of name.split(' ')) {
    const last = out[out.length - 1]
    if (last && `${last} ${word}`.length <= max) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out.length > 2 && max === 10 ? stickerLines(name, 11) : out
}

const CONDENSED: CSSProperties = { fontWeight: 900, fontStretch: '72%' }
const MONO: CSSProperties = { fontFamily: 'ui-monospace, Consolas, monospace', fontWeight: 700 }
const FAINT = 'var(--sticker-faint, var(--text-faint))'

/** The name of the stamp, in one or two lines starting at `y`. */
function Name({ lines, y, fill }: { lines: string[]; y: number; fill: string }) {
  const longest = Math.max(...lines.map((l) => l.length))
  const size = longest <= 7 ? 12.4 : longest <= 9 ? 11 : longest <= 10 ? 10.2 : 9.4
  return (
    <>
      {lines.map((line, i) => (
        <text key={line} x="0" y={y + i * (size + 0.4)} textAnchor="middle" fontSize={size} className="stamp-text" style={{ ...CONDENSED, fill }}>
          {line.toUpperCase()}
        </text>
      ))}
    </>
  )
}

/** The band with the induction in which it was earned. */
function Band({ y, term, ink, paper }: { y: number; term: string | null; ink: string; paper: string }) {
  return (
    <>
      <rect x="-15" y={y} width="30" height="11" rx="1.5" style={{ fill: ink }} />
      <text x="0" y={y + 8.8} textAnchor="middle" fontSize="9.6" letterSpacing=".4" className="stamp-text" style={{ ...CONDENSED, fill: paper }}>
        {term ?? 'PUJ'}
      </text>
    </>
  )
}

/** The engraved drawing of a milestone inside a box `width` wide whose top is at `y`. */
function Engraving({ of, width, y, ink, paper }: { of: MilestoneKey; width: number; y: number; ink: string; paper: string }) {
  return (
    <svg x={-width / 2} y={y} width={width} height={width * 0.7} viewBox="0 0 100 70" overflow="visible" style={{ color: ink, ['--ms-hole' as string]: paper } as CSSProperties}>
      {MILESTONE_ART[of]}
    </svg>
  )
}

interface ArtProps {
  milestone: Milestone
  named?: boolean // says what it is and in which induction it was earned
  art?: (committee: Committee) => StampArt | null // the logo of each committee (the PDF embeds them)
}

/** The stamp alone, around (0, 0) in a box from -50 to 50. */
export function StickerArt({ milestone, named = false, art = stampArtOf }: ArtProps) {
  const uid = `ms${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const { key, family, earned } = milestone
  const committee = key.startsWith('lead-') ? committeeOf(key.slice('lead-'.length)) : null

  /** What goes in the middle: the logo of the committee for its coordi, the engraving for the rest. */
  const middle = (width: number, y: number, ink: string, paper: string) =>
    key.startsWith('lead-') ? (
      committee ? <Drawing id={uid} c={committee} x={0} y={y + width * 0.35} r={width * 0.4} ink={ink} art={art(committee)} /> : null
    ) : (
      <Engraving of={key} width={width} y={y} ink={ink} paper={paper} />
    )

  if (!earned)
    return (
      <>
        <path d={SHAPES[family]} fill="none" strokeWidth="2.4" strokeDasharray="5 5" opacity=".65" style={{ stroke: FAINT }} />
        <g opacity=".5">{middle(64, -22, FAINT, 'var(--surface)')}</g>
      </>
    )

  if (family === 'lead') {
    const ink = 'var(--medal-ink)'
    const face = 'var(--ms-face)'
    return (
      <>
        <defs>
          <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1">
            {['var(--foil-a)', 'var(--foil-b)', 'var(--foil-c)', 'var(--foil-d)'].map((colour, i) => (
              <stop key={colour} offset={[0, 0.34, 0.62, 1][i]} style={{ stopColor: colour }} />
            ))}
          </linearGradient>
        </defs>
        <path d={ROSETTE} transform="translate(1 3)" opacity=".24" style={{ fill: ink }} />
        <path d={ROSETTE} fill={`url(#${uid}g)`} strokeWidth=".7" style={{ stroke: ink }} />
        <circle r="39" strokeWidth="1.4" style={{ fill: face, stroke: ink }} />
        <circle r="35.5" fill="none" strokeWidth=".8" strokeDasharray="2.5 2.6" style={{ stroke: ink }} />
        <path d={CROWN} transform={named ? 'translate(0 7) scale(.62)' : 'translate(0 4) scale(.6)'} fill={`url(#${uid}g)`} strokeWidth="1.8" strokeLinejoin="round" style={{ stroke: ink }} />
        {named ? (
          <>
            {committee && (
              <text x="0" y="-22" textAnchor="middle" fontSize="6.4" letterSpacing="1.4" className="stamp-text" style={{ ...MONO, fill: ink }}>
                COORDI
              </text>
            )}
            {middle(committee ? 42 : 40, committee ? -22 : -26, ink, face)}
            <Name lines={[committee ? committee.name : milestone.name]} y={17.5} fill={ink} />
            <Band y={22} term={milestone.term} ink={ink} paper={face} />
          </>
        ) : (
          middle(committee ? 62 : 56, committee ? -18 : -17, ink, face)
        )}
      </>
    )
  }

  const ink = `var(--ms-${INK_OF[key] ?? 'navy'})`
  const paper = 'var(--ms-paper)'
  const shape = SHAPES[family]
  const lines = stickerLines(milestone.name)
  const round = family === 'journey'
  return (
    <>
      <path d={shape} transform="translate(2 3.5) scale(1.05)" opacity=".2" style={{ fill: 'var(--plate-b)' }} />
      <path d={shape} transform="scale(1.05)" style={{ fill: paper }} />
      <path d={shape} strokeWidth="3.4" strokeLinejoin="round" style={{ fill: ink, fillOpacity: 0.06, stroke: ink }} />
      <path d={shape} transform="scale(.89)" fill="none" strokeWidth="1" strokeLinejoin="round" style={{ stroke: ink }} />
      {named ? (
        <>
          {round ? (
            <>
              <path id={`${uid}t`} d="M-35.5 0A35.5 35.5 0 0 1 35.5 0" fill="none" />
              <text fontSize="6.6" letterSpacing="1.3" className="stamp-text" style={{ ...MONO, fill: ink }}>
                <textPath href={`#${uid}t`} startOffset="50%" textAnchor="middle">
                  INDUCCIÓN JAVERIANA
                </textPath>
              </text>
            </>
          ) : (
            <text x={family === 'flops' ? -6 : 0} y="-31" textAnchor="middle" fontSize="6.4" letterSpacing="1.3" className="stamp-text" style={{ ...MONO, fill: ink }}>
              INDUCCIÓN
            </text>
          )}
          {middle(lines.length > 1 ? 46 : 49, -28, ink, paper)}
          <Name lines={lines} y={lines.length > 1 ? 15.5 : 23} fill={ink} />
          <Band y={32.5} term={milestone.term} ink={ink} paper={paper} />
        </>
      ) : (
        middle(68, -24, ink, paper)
      )}
    </>
  )
}

export default function MilestoneSticker({ milestone, named = false, size = 72 }: { milestone: Milestone; named?: boolean; size?: number }) {
  return (
    <svg viewBox="-53 -53 106 106" width={size} height={size} aria-hidden="true" style={{ flex: 'none', overflow: 'visible' }}>
      <StickerArt milestone={milestone} named={named} />
    </svg>
  )
}
