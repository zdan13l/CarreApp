import { useId, type CSSProperties, type KeyboardEvent } from 'react'
import type { Committee } from '../lib/committees'
import type { StampArt } from '../lib/committeeStamps'
import type { Milestone } from '../lib/milestones'
import { StickerArt } from './MilestoneSticker'

// The suitcase of the traveller, where a stamp is struck for everything earned: pale parchment leather with two cognac straps, brass buckles and
// corners, a plate with the initials of its owner and a tag on the handle. The same SVG for the screen (each stamp can be tapped) and the PDF.
type Spot = [x: number, y: number, turn: number]
// where the stamps fall on a suitcase of 320 × 460, by how many there are: the fewer, the bigger
const LAYOUTS: { scale: number; at: Spot[] }[] = [
  { scale: 1.85, at: [[160, 240, -7]] },
  { scale: 1.5, at: [[120, 178, -9], [200, 324, 7]] },
  { scale: 1.34, at: [[104, 156, -10], [218, 242, 8], [122, 352, -5]] },
  { scale: 1.27, at: [[100, 156, -10], [222, 170, 8], [98, 316, 7], [220, 336, -8]] },
  { scale: 1.12, at: [[92, 142, -9], [228, 150, 7], [160, 250, -4], [92, 356, -5], [228, 360, 9]] },
  { scale: 1.12, at: [[92, 140, -9], [228, 148, 7], [96, 248, 6], [226, 258, -8], [94, 358, -5], [226, 364, 9]] },
  { scale: 1.08, at: [[76, 136, -11], [244, 134, 9], [160, 182, -3], [74, 250, 8], [246, 250, -10], [120, 360, -7], [220, 352, 7]] },
  { scale: 1.08, at: [[76, 136, -11], [244, 134, 9], [160, 180, -3], [74, 246, 8], [246, 246, -10], [158, 290, 7], [80, 362, -7], [240, 364, 5]] },
]

/** Where each stamp goes and how big. */
export function stickerSpots(count: number): { spot: Spot; scale: number }[] {
  if (count < 1) return []
  const { at, scale } = LAYOUTS[Math.min(count, LAYOUTS.length) - 1]
  return at.map((spot) => ({ spot, scale }))
}

const STRAPS = [52, 244] // the left edge of each strap
const STRAP_WIDTH = 24
/** The brass protector of one corner: drawn for the top left one and mirrored for the others. */
const CORNER = 'M8 98V70C8 55.6 19.6 44 34 44H62C62 49 58 52 52 53C34 56 19 68 16 92C15 97 12 98 8 98Z'
const CORNERS = ['', 'translate(320 0) scale(-1 1)', 'translate(0 482) scale(1 -1)', 'translate(320 482) scale(-1 -1)']

const stop = (colour: string, offset: number) => <stop offset={offset} style={{ stopColor: colour } as CSSProperties} />
const LETTERS: CSSProperties = { fontWeight: 900, fontStretch: '76%', letterSpacing: '.08em' }

export default function MilestoneSuitcase({ stickers, initials = '', onOpen, art }: {
  stickers: Milestone[]
  initials?: string
  onOpen?: (milestone: Milestone) => void
  art?: (committee: Committee) => StampArt | null // the logos of the committees (the PDF embeds them)
}) {
  const id = `case${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const leather = `url(#${id}l)`
  const strap = `url(#${id}s)`
  const brass = `url(#${id}b)`
  const spots = stickerSpots(stickers.length)
  const press = (m: Milestone) => (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    onOpen?.(m)
  }
  return (
    <svg className="suitcase" viewBox="0 0 320 460" width="320" height="460" role="group" aria-label={`Tu maleta, con ${stickers.length} ${stickers.length === 1 ? 'sello' : 'sellos'}`}>
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2=".7" y2="1">
          {stop('var(--case-light)', 0)}
          {stop('var(--case)', 0.45)}
          {stop('var(--case-deep)', 1)}
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          {stop('var(--case-strap-deep)', 0)}
          {stop('var(--case-strap)', 0.45)}
          {stop('var(--case-strap-deep)', 1)}
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          {stop('var(--foil-b)', 0)}
          {stop('var(--foil-c)', 0.4)}
          {stop('var(--foil-d)', 0.65)}
          {stop('var(--foil-a)', 1)}
        </linearGradient>
        {/* the grain of the leather */}
        <filter id={`${id}g`} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .08  0 0 0 .22 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>

      <ellipse cx="160" cy="450" rx="150" ry="8" fill="var(--plate-b)" opacity=".26" />
      {[44, 240].map((x) => (
        <rect key={x} x={x} y="432" width="36" height="14" rx="5" fill={brass} />
      ))}

      {/* the handle, of the same leather as the straps, on two brass mounts */}
      <path d="M114 46V28a16 16 0 0 1 16-16h60a16 16 0 0 1 16 16v18" fill="none" stroke="var(--case-strap-deep)" strokeWidth="16" />
      <path d="M114 46V28a16 16 0 0 1 16-16h60a16 16 0 0 1 16 16v18" fill="none" stroke="var(--case-strap)" strokeWidth="10" />
      <path d="M114 46V28a16 16 0 0 1 16-16h60a16 16 0 0 1 16 16v18" fill="none" stroke="var(--foil-b)" strokeWidth="1" strokeDasharray="4 4" opacity=".7" />
      {[101, 193].map((x) => (
        <rect key={x} x={x} y="34" width="26" height="16" rx="5" fill={brass} />
      ))}

      {/* the body */}
      <rect x="8" y="44" width="304" height="394" rx="26" fill={leather} stroke="var(--case-deep)" strokeWidth="3" />
      <rect x="8" y="44" width="304" height="394" rx="26" fill="var(--case-stitch)" filter={`url(#${id}g)`} />
      <path d={Array.from({ length: 56 }, (_, i) => `M10 ${62 + i * 6.6}H310`).join('')} stroke="var(--case-stitch)" strokeWidth=".5" opacity=".14" />
      <rect x="19" y="55" width="282" height="372" rx="17" fill="none" stroke="var(--case-stitch)" strokeWidth="1.2" strokeDasharray="5 4" opacity=".55" />

      {STRAPS.map((x) => (
        <g key={x}>
          <rect x={x + 3} y="44" width={STRAP_WIDTH} height="394" fill="var(--plate-b)" opacity=".2" />
          <rect x={x} y="44" width={STRAP_WIDTH} height="394" fill={strap} />
          <path d={`M${x + 4} 48V434M${x + STRAP_WIDTH - 4} 48V434`} stroke="var(--foil-b)" strokeWidth="1" strokeDasharray="4 4" opacity=".65" />
          {/* the buckle */}
          <rect x={x - 5} y="56" width={STRAP_WIDTH + 10} height="22" rx="5" fill="none" stroke={brass} strokeWidth="4.5" />
          <path d={`M${x + STRAP_WIDTH / 2} 56v20`} stroke={brass} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ))}

      {CORNERS.map((mirror) => (
        <g key={mirror} transform={mirror || undefined}>
          <path d={CORNER} fill={brass} />
          {[[16, 78], [24, 57], [48, 49]].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="2" fill="var(--medal-ink)" opacity=".55" />
          ))}
        </g>
      ))}

      {initials && (
        <>
          <rect x="128" y="57" width="64" height="21" rx="10.5" fill={brass} />
          <rect x="131" y="60" width="58" height="15" rx="7.5" fill="none" stroke="var(--medal-ink)" strokeWidth=".8" opacity=".5" />
          <text x="160.5" y="72.5" textAnchor="middle" fill="var(--medal-ink)" fontSize="13" style={LETTERS}>
            {initials}
          </text>
        </>
      )}

      {/* the tag that hangs from the handle */}
      <path d="M204 22C220 8 232 8 244 16" fill="none" stroke="var(--foil-c)" strokeWidth="1.6" />
      <g transform="translate(240 8) rotate(13)">
        <path d="M0 10L9 0H48Q54 0 54 6V26Q54 32 48 32H9L0 22Z" fill="var(--puj-white)" stroke="var(--case-strap-deep)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="9" cy="16" r="3" fill="none" stroke="var(--foil-a)" strokeWidth="2" />
        <text x="33" y="21.5" textAnchor="middle" fill="var(--case-ink)" fontSize="15" style={LETTERS}>
          PUJ
        </text>
      </g>

      {stickers.length === 0 && (
        <text x="160" y="246" textAnchor="middle" fill="var(--case-ink)" fontSize="17" style={{ fontWeight: 800, fontStretch: '76%' }}>
          Aquí va tu primer sello
        </text>
      )}
      {stickers.map((m, i) => {
        const { spot: [x, y, turn], scale } = spots[i]
        return (
          <g
            key={`${m.key}-${m.term}-${i}`}
            className="case-sticker"
            transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`}
            {...(onOpen ? { role: 'button', tabIndex: 0, 'aria-label': `${m.name}: ganado`, 'aria-haspopup': 'dialog' as const, onClick: () => onOpen(m), onKeyDown: press(m) } : {})}
          >
            <g className="sticker-on" style={{ ['--i' as string]: i } as CSSProperties}>
              <StickerArt milestone={m} named art={art} />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
