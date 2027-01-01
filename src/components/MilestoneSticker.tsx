import type { CSSProperties } from 'react'
import {
  ArrowLeftRight, BookMarked, BookOpen, Cake, Compass, Crown, Flag, Flame, Footprints, Gem, Globe, Heart, Hexagon, Hourglass, Lamp, Landmark,
  Languages, Layers, Luggage, Mails, Medal, Megaphone, PartyPopper, PenLine, Plane, Repeat, Route, ShieldCheck, Shuffle, Stamp, Star, Tent,
  Timer, TowerControl, Trophy, Users, type LucideIcon,
} from 'lucide-react'
import type { Milestone, MilestoneFamily, MilestoneKey } from '../lib/milestones'

// A milestone as a sticker for the suitcase: the shape and the colour say its family, with a white die-cut edge; what has not been earned is only
// its dashed outline. The same SVG for the screen and the PDF, so it uses no color literals.
const ICONS: Record<MilestoneKey, LucideIcon> = {
  first: Plane, return: Repeat, traveller: Luggage, legend: Crown, heritage: Landmark, nonstop: Route,
  runner: Footprints, base: Tent, bothsides: ArrowLeftRight, marathon: Timer, lighthouse: Lamp, tower: TowerControl,
  chameleon: Shuffle, allsix: Hexagon, loyal: Heart, doubleshift: Layers, lead: Megaphone, captain: Star,
  stamps: Stamp, stamps25: BookMarked, stamps50: BookOpen, explorer: Compass, polyglot: Languages, worlds: Globe,
  firstwin: Flag, streak: Flame, unbeaten: ShieldCheck, podium: Medal, champion: Trophy, twice: Gem,
  letter: PenLine, capsule: Hourglass, letters: Mails, company: Users, crowd: PartyPopper, birthday: Cake,
}

const around = (radius: number, angle: number) => `${(50 + radius * Math.cos(angle)).toFixed(2)} ${(50 + radius * Math.sin(angle)).toFixed(2)}`
/** A ring of waves: a rosette bulges out, a postage stamp is bitten in. */
const waves = (count: number, radius: number, control: number) =>
  `M${around(radius, 0)}` + Array.from({ length: count }, (_, i) => `Q${around(control, ((i + 0.5) * 2 * Math.PI) / count)} ${around(radius, ((i + 1) * 2 * Math.PI) / count)}`).join('') + 'Z'

const SHAPES: Record<MilestoneFamily, string> = {
  journey: 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92Z',
  role: 'M50 3L92 17V51C92 75 73 89 50 97C27 89 8 75 8 51V17Z',
  committees: 'M50 3L91 26.5V73.5L50 97L9 73.5V26.5Z',
  passport: 'M15 11H85Q96 11 96 22V78Q96 89 85 89H15Q4 89 4 78V22Q4 11 15 11Z',
  glory: waves(16, 44, 52),
  memory: waves(24, 47, 40),
}
const FILLS: Record<MilestoneFamily, string> = {
  journey: 'var(--sticker-blue)', role: 'var(--sticker-green)', committees: 'var(--sticker-purple)', passport: 'var(--sticker-red)', glory: 'var(--foil-b)', memory: 'var(--sticker-orange)',
}

/** The name cut into lines that fit inside a sticker. */
export function stickerLines(name: string, max = 10): string[] {
  const out: string[] = []
  for (const word of name.split(' ')) {
    const last = out[out.length - 1]
    if (last && `${last} ${word}`.length <= max) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out
}

const LETTERS: CSSProperties = { fontWeight: 900, fontStretch: '76%' }

/** The drawing alone, in a box of 100 × 100. With `named` it says what it is and in which induction it was earned. */
export function StickerArt({ milestone, named = false }: { milestone: Milestone; named?: boolean }) {
  const { key, family, earned } = milestone
  const Icon = ICONS[key]
  const shape = SHAPES[family]
  if (!earned)
    return (
      <>
        <path d={shape} fill="none" stroke="var(--sticker-faint, var(--text-faint))" strokeWidth="2.5" strokeDasharray="5 5" opacity=".65" />
        <Icon x={31} y={31} width={38} height={38} color="var(--sticker-faint, var(--text-faint))" strokeWidth={1.8} opacity=".6" />
      </>
    )
  const text = family === 'glory' ? 'var(--medal-ink)' : 'var(--puj-white)'
  const lines = stickerLines(milestone.name)
  const first = lines.length > 1 ? 57 : 64
  return (
    <>
      <path d={shape} transform="translate(2.5 4)" fill="var(--plate-b)" opacity=".28" />
      <path d={shape} fill="var(--puj-white)" stroke="var(--puj-white)" strokeWidth="3" strokeLinejoin="round" />
      <path d={shape} transform="translate(50 50) scale(.9) translate(-50 -50)" fill={FILLS[family]} />
      <path d={shape} transform="translate(50 50) scale(.79) translate(-50 -50)" fill="none" stroke={text} strokeWidth="1.2" strokeDasharray="3 3" strokeLinecap="round" opacity=".75" />
      {named ? (
        <>
          <Icon x={37} y={17} width={26} height={26} color={text} strokeWidth={2.1} />
          {lines.map((line, i) => (
            <text key={line} x="50" y={first + i * 12.5} textAnchor="middle" fill={text} fontSize="12.5" style={LETTERS}>
              {line.toUpperCase()}
            </text>
          ))}
          {milestone.term && (
            <text x="50" y={lines.length > 1 ? 83 : 80} textAnchor="middle" fill={text} fontSize="10.5" opacity=".9" style={LETTERS}>
              {milestone.term}
            </text>
          )}
        </>
      ) : (
        <Icon x={29} y={29} width={42} height={42} color={text} strokeWidth={2} />
      )}
    </>
  )
}

export default function MilestoneSticker({ milestone, named = false, size = 72 }: { milestone: Milestone; named?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ flex: 'none', overflow: 'visible' }}>
      <StickerArt milestone={milestone} named={named} />
    </svg>
  )
}
