// «Tus comités»: one rubber stamp for every induction in a committee, like the entries stamped at a border. Each committee has the shape of its own
// stamp, and the one of an induction the person coordinated is not a stamp of ink but a golden medal: a rosette with a crown. The same drawing is the sheet of the passport and its page of the PDF, so the
// colours arrive already resolved (`palette`) and are set with `style`, where CSS variables work.
import { useId, type KeyboardEvent } from 'react'
import { committeeOf, type Committee } from '../lib/committees'
import type { CommitteeStamp, StampArt, StampSheet } from '../lib/committeeStamps'

export interface StampPalette {
  ink: (c: Committee) => string // the ink of a stamp
  /** The medal of who coordinated: its foil from dark to light, the face under the letters, the letters, and the deeper ones on the foil band. */
  medal: { foil: [string, string, string, string]; face: string; ink: string; deep: string }
  gold: string
  paper: string // the letters on a filled band
  faint: string // the committees still waiting
  line: string // the engraving of the sheet
}

type Point = [number, number]
const around = (n: number, r: number, off = 0): Point[] => Array.from({ length: n }, (_, i) => { const a = ((i * 360) / n - 90 + off) * (Math.PI / 180); return [r * Math.cos(a), r * Math.sin(a)] })
const round = (v: number) => Math.round(v * 10) / 10
const closed = (p: Point[]) => `M${p.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`
const circle = (r: number) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`

/** The outline of each committee, so a stamp is known before it is read; a committee made later gets a round one. */
const SHAPES: Record<string, (r: number) => string> = {
  bienvenida: (r) => closed(around(8, r * 1.05, 22.5)),
  carrera: (r) => { const w = r * 1.06, h = r * 0.94, c = r * 0.3; return `M${round(-w + c)} ${round(-h)}H${round(w - c)}Q${round(w - c)} ${round(-h + c)} ${round(w)} ${round(-h + c)}V${round(h - c)}Q${round(w - c)} ${round(h - c)} ${round(w - c)} ${round(h)}H${round(-w + c)}Q${round(-w + c)} ${round(h - c)} ${round(-w)} ${round(h - c)}V${round(-h + c)}Q${round(-w + c)} ${round(-h + c)} ${round(-w + c)} ${round(-h)}Z` },
  conzumo: (r) => closed(around(6, r * 1.1, 30)),
  caos: (r) => closed(Array.from({ length: 36 }, (_, i) => { const a = (i * 10 - 90) * (Math.PI / 180), q = i % 2 ? r * 0.99 : r * 1.1; return [q * Math.cos(a), q * Math.sin(a)] as Point })),
  meraki: (r) => { const p = around(20, r * 1.01); return `M${round(p[0][0])} ${round(p[0][1])}${p.map((_, i) => { const [x, y] = p[(i + 1) % p.length]; return `A${round(r * 0.18)} ${round(r * 0.18)} 0 0 1 ${round(x)} ${round(y)}` }).join('')}Z` },
  clausura: (r) => { const w = r * 0.98, h = r * 1.04; return `M${round(-w)} ${round(h)}V${round(-h * 0.18)}C${round(-w)} ${round(-h * 1.28)} ${round(w)} ${round(-h * 1.28)} ${round(w)} ${round(-h * 0.18)}V${round(h)}Z` },
}
const shapeOf = (key: string, r: number) => (SHAPES[key] ?? circle)(r)

// the medal of who coordinated: the rays of its rosette, the crown, and the committees whose corners would stick out of it (their face is round)
const ROSETTE = closed(Array.from({ length: 64 }, (_, i) => { const a = (i * (360 / 64) - 90) * (Math.PI / 180), q = i % 2 ? 69 : 77; return [q * Math.cos(a), q * Math.sin(a)] as Point }))
const CROWN = 'M-17 -60L-21 -81L-9 -71L0 -87L9 -71L21 -81L17 -60Z'
const CORNERED = new Set(['carrera', 'clausura'])

// where the stamps fall on the sheet, by how many there are (the sheet is 320 × 436)
const LAYOUT: Record<number, { scale: number; at: [number, number, number][] }> = {
  1: { scale: 1.6, at: [[160, 160, -7]] },
  2: { scale: 1.28, at: [[104, 104, -8], [214, 238, 7]] },
  3: { scale: 1.14, at: [[94, 88, -9], [226, 130, 8], [122, 248, -4]] },
  4: { scale: 1.02, at: [[82, 86, -9], [237, 108, 8], [84, 238, 6], [236, 256, -7]] },
  5: { scale: 0.8, at: [[82, 58, -8], [236, 64, 7], [84, 170, 5], [238, 176, -6], [160, 280, -4]] },
  6: { scale: 0.76, at: [[84, 54, -8], [234, 60, 7], [82, 166, 6], [236, 172, -6], [86, 280, -5], [232, 284, 8]] },
}

const ENGRAVING = Array.from({ length: 9 }, (_, i) => closed(Array.from({ length: 180 }, (_, j) => { const a = (j * 2 * Math.PI) / 180, q = 40 + i * 14 + 7 * Math.sin(a * 12 + i); return [160 + q * Math.cos(a), 190 + q * Math.sin(a)] as Point })))

function Letters({ x = 0, y, size, fill, spacing = 0, children }: { x?: number; y: number; size: number; fill: string; spacing?: number; children: string }) {
  return <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={800} letterSpacing={spacing} className="stamp-text" style={{ fill }}>{children}</text>
}

/** The drawing in the middle of a stamp, in one ink: the rings and the name of the logo are left outside the clip. */
export function Drawing({ id, c, x, y, r, ink, art }: { id: string; c: Committee; x: number; y: number; r: number; ink: string; art: StampArt | null }) {
  if (!art) return <Letters x={x} y={y + r * 0.45} size={r * 1.3} fill={ink}>{c.name.charAt(0).toUpperCase()}</Letters>
  const size = art.kind === 'logo' ? r / 0.34 : r * 2
  return (
    <>
      <defs>
        <clipPath id={`${id}c`}><circle cx={x} cy={y} r={r} /></clipPath>
        <filter id={`${id}f`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          {art.kind === 'logo' && (
            <>
              {/* the darker the drawing, the more ink; the white of the logo prints nothing */}
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.33 -0.45 -0.22 1 0" result="dark" />
              <feComponentTransfer in="dark" result="mask"><feFuncA type="linear" slope="2.5" intercept="-0.14" /></feComponentTransfer>
            </>
          )}
          <feFlood style={{ floodColor: ink }} result="ink" />
          <feComposite in="ink" in2={art.kind === 'logo' ? 'mask' : 'SourceAlpha'} operator="in" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <image href={art.href} x={x - size / 2} y={y - size / 2} width={size} height={size} preserveAspectRatio="xMidYMid meet" filter={`url(#${id}f)`} />
      </g>
    </>
  )
}

export default function CommitteeStamps({ sheet, palette, art, onOpen }: {
  sheet: StampSheet
  palette: StampPalette
  art: (c: Committee) => StampArt | null
  /** Tapping a stamp (or a committee that waits) opens its story. */
  onOpen?: (c: Committee, lead: boolean) => void
}) {
  const uid = `cs${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const open = (c: Committee, lead: boolean, label: string) =>
    onOpen
      ? {
          role: 'button',
          tabIndex: 0,
          'aria-label': label,
          className: 'stamp-hit',
          onClick: () => onOpen(c, lead),
          onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(c, lead) } },
        }
      : {}

  const label = (s: CommitteeStamp, c: Committee) => `Comité ${c.name}, inducción ${s.term}${s.lead ? ', lo coordinaste' : ''}`

  /** The letters every stamp carries: the role on top, the drawing, the name and the induction on a band. */
  const words = (c: Committee, s: CommitteeStamp, i: number, ink: string, band: string, term: string) => {
    const name = c.name.toUpperCase()
    return (
      <>
        <Letters y={-39} size={9.5} spacing={1.6} fill={ink}>{s.lead ? 'COORDI' : 'INDUCCIÓN'}</Letters>
        <Drawing id={`${uid}s${i}`} c={c} x={0} y={-12} r={25} ink={ink} art={art(c)} />
        <Letters y={24} size={Math.min(13.5, round(148 / Math.max(name.length, 1)))} spacing={1} fill={ink}>{name}</Letters>
        <rect x={-28} y={29} width={56} height={19} rx={3} {...(s.lead ? { fill: band } : { style: { fill: band } })} />
        <Letters y={43} size={s.term.length > 4 ? 10 : 13} spacing={s.term.length > 4 ? 1 : 2.4} fill={term}>{s.term}</Letters>
      </>
    )
  }

  const inked = (c: Committee, s: CommitteeStamp, i: number) => {
    const ink = palette.ink(c)
    const outline = shapeOf(c.key, 64)
    return (
      <>
        <path d={outline} strokeWidth="3.6" strokeLinejoin="round" style={{ fill: ink, fillOpacity: 0.07, stroke: ink }} />
        <path d={outline} transform="scale(.885)" fill="none" strokeWidth="1.3" strokeLinejoin="round" strokeDasharray="2.5 2.6" style={{ stroke: ink }} />
        {words(c, s, i, ink, ink, palette.paper)}
      </>
    )
  }

  /** Who coordinated does not get a stamp of ink: a golden medal with a rosette and a crown, drawn a little smaller so it takes the same room. */
  const medal = (c: Committee, s: CommitteeStamp, i: number) => {
    const { face, ink, deep } = palette.medal
    const foil = `url(#${uid}m${i})`
    const outline = CORNERED.has(c.key) ? circle(64) : shapeOf(c.key, 62)
    return (
      <g transform="translate(0 6) scale(.86)">
        <defs>
          <linearGradient id={`${uid}m${i}`} x1="0" y1="0" x2="1" y2="1">
            {[0, 0.34, 0.62, 1].map((at, k) => <stop key={at} offset={at} style={{ stopColor: palette.medal.foil[k] }} />)}
          </linearGradient>
        </defs>
        <path d={ROSETTE} transform="translate(0 4)" style={{ fill: ink, fillOpacity: 0.24 }} />
        <path d={ROSETTE} fill={foil} strokeWidth=".8" style={{ stroke: ink }} />
        <path d={outline} strokeWidth="5" strokeLinejoin="round" stroke={foil} style={{ fill: face }} />
        <path d={outline} transform="scale(.885)" fill="none" strokeWidth="1.3" strokeLinejoin="round" style={{ stroke: palette.medal.foil[0] }} />
        {words(c, s, i, ink, foil, deep)}
        <path d={CROWN} fill={foil} strokeWidth="1.6" strokeLinejoin="round" style={{ stroke: ink }} />
      </g>
    )
  }

  const stamp = (s: CommitteeStamp, i: number, x: number, y: number, tilt: number, scale: number) => {
    const c = committeeOf(s.committee)!
    return (
      <g key={`${s.committee}-${s.term}`} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale})`} {...open(c, s.lead, label(s, c))}>
        <g className="pp-stamp" style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
          {s.lead ? medal(c, s, i) : inked(c, s, i)}
        </g>
      </g>
    )
  }

  /** A committee still waiting: its outline in dots, its drawing faint and its name. */
  const waiting = (c: Committee, id: string, x: number, y: number, r: number, size: number) => (
    <g key={c.key} {...open(c, false, `Comité ${c.name}: conocerlo`)}>
      <path d={shapeOf(c.key, r)} transform={`translate(${x} ${y})`} fill="transparent" strokeWidth="1.3" strokeDasharray="3.5 3.5" strokeLinejoin="round" style={{ stroke: palette.faint }} />
      <g opacity=".6"><Drawing id={id} c={c} x={x} y={y} r={r * 0.68} ink={palette.faint} art={art(c)} /></g>
      <Letters x={x} y={round(y + r * 1.1 + size + 2)} size={size} fill={palette.faint}>{c.name}</Letters>
    </g>
  )

  const shown = sheet.stamps
  const others = sheet.others ?? []
  const never = shown.length === 0
  const columns = others.length > 6 ? 3 : 2
  const cell = 372 / Math.max(1, Math.ceil(others.length / columns))
  const step = Math.min(58, 290 / Math.max(1, others.length))
  return (
    <svg viewBox="0 0 320 436" className="stamp-sheet" role="group" aria-label="Los sellos de tus comités">
      <g fill="none" strokeWidth=".5" opacity=".28" style={{ stroke: palette.line }}>{ENGRAVING.map((d, i) => <path key={i} d={d} />)}</g>
      {never ? (
        <>
          {others.map((c, i) => waiting(c, `${uid}w${i}`, columns === 2 ? (i % 2 ? 228 : 92) : 60 + (i % 3) * 100, round(cell * 0.44 + Math.floor(i / columns) * cell), Math.min(40, cell * 0.33), 13))}
          <Letters x={160} y={420} size={12} fill={palette.faint}>Aquí se estampan los comités en los que estés</Letters>
        </>
      ) : (
        <>
          {shown.map((s, i) => { const layout = LAYOUT[Math.min(shown.length, 6)]; return stamp(s, i, layout.at[i][0], layout.at[i][1], layout.at[i][2], layout.scale) })}
          {sheet.others && others.length > 0 && (
            <>
              <path d="M16 348H304" strokeDasharray="3 4" style={{ stroke: palette.line }} />
              <Letters x={160} y={364} size={10} spacing={2.4} fill={palette.faint}>LOS OTROS COMITÉS</Letters>
              {others.map((c, i) => waiting(c, `${uid}o${i}`, round(160 + (i - (others.length - 1) / 2) * step), 394, Math.min(20, step * 0.36), others.length > 6 ? 8.5 : 10.5))}
            </>
          )}
          {sheet.others && others.length === 0 && (
            <>
              <path d="M16 372H304" style={{ stroke: palette.gold }} />
              <Letters x={160} y={398} size={13} spacing={3} fill={palette.gold}>TODOS LOS COMITÉS</Letters>
            </>
          )}
        </>
      )}
    </svg>
  )
}
