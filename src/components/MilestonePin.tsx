import { useId, type CSSProperties } from 'react'
import { Crown, Footprints, Hourglass, Luggage, Medal, Megaphone, Plane, Shuffle, Stamp, Tent, TowerControl, Trophy, type LucideIcon } from 'lucide-react'
import type { MilestoneFamily, MilestoneKey } from '../lib/milestones'

// A milestone as an embroidered travel patch: the shape says its family, the colour fills it once it is earned (a stitched line inside), and
// until then only its dashed outline waits. The same SVG for the screen and the PDF.
const ICONS: Record<MilestoneKey, LucideIcon> = {
  first: Plane, traveller: Luggage, legend: Crown,
  runner: Footprints, base: Tent, lead: Megaphone,
  chameleon: Shuffle, stamps: Stamp, capsule: Hourglass,
  podium: Medal, champion: Trophy, tower: TowerControl,
}

const rosette = () => {
  const point = (radius: number, angle: number) => `${(50 + radius * Math.cos(angle)).toFixed(2)} ${(50 + radius * Math.sin(angle)).toFixed(2)}`
  const petals = 16
  return `M${point(44, 0)}` + Array.from({ length: petals }, (_, i) => `Q${point(52, ((i + 0.5) * 2 * Math.PI) / petals)} ${point(44, ((i + 1) * 2 * Math.PI) / petals)}`).join('') + 'Z'
}
const SHAPES: Record<MilestoneFamily, string> = {
  journey: 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92Z',
  role: 'M50 3L92 17V51C92 75 73 89 50 97C27 89 8 75 8 51V17Z',
  collection: 'M50 3L91 26.5V73.5L50 97L9 73.5V26.5Z',
  glory: rosette(),
}
const INKS: Record<MilestoneFamily, string> = { journey: 'var(--ink-1)', role: 'var(--ink-3)', collection: 'var(--ink-4)', glory: '' } // glory is gold
const GOLD = ['var(--foil-b)', 'var(--foil-c)', 'var(--foil-d)', 'var(--foil-a)']

export default function MilestonePin({ milestone, family, earned, size = 72 }: { milestone: MilestoneKey; family: MilestoneFamily; earned: boolean; size?: number }) {
  const foil = `pin${useId().replace(/:/g, '')}`
  const Icon = ICONS[milestone]
  const gold = family === 'glory' || milestone === 'legend'
  const thread = gold ? 'var(--medal-ink)' : 'var(--surface)'
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ flex: 'none', overflow: 'visible' }}>
      {earned && gold && (
        <defs>
          <linearGradient id={foil} gradientUnits="userSpaceOnUse" x1="14" y1="6" x2="86" y2="96">
            {GOLD.map((colour, k) => <stop key={k} offset={k / (GOLD.length - 1)} style={{ stopColor: colour } as CSSProperties} />)}
          </linearGradient>
        </defs>
      )}
      {earned ? (
        <>
          <path d={SHAPES[family]} fill={gold ? `url(#${foil})` : INKS[family]} />
          <path d={SHAPES[family]} transform="translate(50 50) scale(.84) translate(-50 -50)" fill="none" stroke={thread} strokeWidth="1.8" strokeDasharray="4 3.4" strokeLinecap="round" />
          <Icon x={29} y={29} width={42} height={42} color={thread} strokeWidth={2} />
        </>
      ) : (
        <>
          <path d={SHAPES[family]} fill="none" stroke="var(--text-faint)" strokeWidth="2" strokeDasharray="5 5" opacity=".7" />
          <Icon x={31} y={31} width={38} height={38} color="var(--text-faint)" strokeWidth={1.6} opacity=".55" />
        </>
      )}
    </svg>
  )
}
