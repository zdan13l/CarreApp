import { useId } from 'react'

// The airmail of the letter to your future self: the envelope on the «Próxima parada» sheet and the pieces of its paper (heading with the
// postage stamp, and the broken wax of a letter that has arrived). The stamp and the wax are also printed in the PDF, so their colours are
// variables that both the stylesheet and the PDF define. They are the same in both themes: it is paper.

/** The envelope seen from behind: closed with the wax of whoever wrote it, or open and waiting for the letter (`seal` null). */
export function AirEnvelope({ seal, note }: { seal: string | null; note?: string }) {
  const open = seal === null
  return (
    <span className="air-box" aria-hidden="true">
      <span className={`air-envelope${open ? ' open' : ''}`}>
        {open && (
          <>
            <span className="air-lid" />
            <span className="air-sheet" />
          </>
        )}
        <span className="air-body">
          <span className="air-face">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <path className="air-folds" d={open ? 'M0 100L42 58M100 100L58 58' : 'M0 100L42 48M100 100L58 48'} />
              {!open && <path className="air-flap" d="M0 0L50 62L100 0Z" />}
            </svg>
            {note && <b className="mono">{note}</b>}
          </span>
          {open && (
            <svg className="air-mouth" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M0 0L50 52L100 0" />
            </svg>
          )}
        </span>
        {seal && <i className="air-wax">{seal}</i>}
      </span>
    </span>
  )
}

const CREST = '/crest-simple.svg'
const STAMP_W = 96
const STAMP_H = 120
const PERFORATIONS = [
  ...Array.from({ length: 11 }, (_, i) => [[i * 9.6, 0], [i * 9.6, STAMP_H]]),
  ...Array.from({ length: 11 }, (_, i) => [[0, (i + 1) * 10], [STAMP_W, (i + 1) * 10]]),
].flat()
const FOIL_STOPS = [['0', 'var(--foil-a)'], ['.36', 'var(--foil-b)'], ['.58', 'var(--foil-c)'], ['1', 'var(--foil-d)']]

const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, '')

/** The postage stamp: the crest in gold on navy, with its perforated edge. The PDF hands the crest as a data URL. */
export function PostageStamp({ code, crest = CREST }: { code: string; crest?: string }) {
  const id = useSvgId()
  const foil = `url(#${id}f)`
  return (
    <svg className="air-art air-stamp" viewBox={`0 0 ${STAMP_W} ${STAMP_H}`} width={STAMP_W} height={STAMP_H} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2=".7">
          {FOIL_STOPS.map(([at, colour]) => <stop key={at} offset={at} stopColor={colour} />)}
        </linearGradient>
        <radialGradient id={`${id}n`} cx=".5" cy=".35" r=".8">
          <stop offset="0" stopColor="var(--post-navy-2)" />
          <stop offset="1" stopColor="var(--post-navy)" />
        </radialGradient>
        <mask id={`${id}h`}>
          <rect width={STAMP_W} height={STAMP_H} fill="white" />
          {PERFORATIONS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="black" />)}
        </mask>
        <mask id={`${id}c`} style={{ maskType: 'alpha' }}>
          <image href={crest} x="24" y="28" width="48" height="60" preserveAspectRatio="xMidYMid meet" />
        </mask>
      </defs>
      <g mask={`url(#${id}h)`}>
        <rect width={STAMP_W} height={STAMP_H} fill="var(--post-paper)" />
        <rect x="6" y="6" width="84" height="108" fill={`url(#${id}n)`} />
        <rect x="9.5" y="9.5" width="77" height="101" fill="none" stroke={foil} strokeWidth="1.4" />
        <rect x="12.5" y="12.5" width="71" height="95" fill="none" stroke={foil} strokeWidth=".6" />
        <text className="mono" x="48" y="26" fontSize="12" fontWeight="800" letterSpacing="0" textAnchor="middle" fill={foil}>JAVERIANA</text>
        <rect x="24" y="28" width="48" height="60" fill={foil} mask={`url(#${id}c)`} />
        <text className="sans" x="49.5" y="103" fontSize="18" fontWeight="800" letterSpacing="3" textAnchor="middle" fill={foil}>{code}</text>
      </g>
    </svg>
  )
}

const WAX = 'M46 6C60 3 66 13 76 18C88 25 85 36 88 47C91 60 80 66 76 76C69 88 58 84 46 88C33 92 27 81 17 76C5 69 9 58 6 46C3 33 14 27 18 17C25 6 34 10 46 6Z'
// where the wax cracked: what is left of that line goes with one half and the rest with the other
const HALVES = [
  { side: 'a', clip: 'M0 0H50L43 24L53 40L40 58L50 74L43 96H0Z', move: 'translate(-3 0) rotate(-3 46 47)' },
  { side: 'b', clip: 'M50 0H96V96H43L50 74L40 58L53 40L43 24Z', move: 'translate(4 2) rotate(4 46 47)' },
]

/** The wax of the envelope once the letter has reached its induction: broken in two. */
export function BrokenWax({ code, initial }: { code: string; initial: string }) {
  const id = useSvgId()
  return (
    <svg className="air-art air-broken" viewBox="0 0 132 112" width="132" height="112" role="img" aria-label={`Abierta en la ${code}`}>
      <defs>
        <radialGradient id={`${id}w`} cx=".34" cy=".28" r=".8">
          <stop offset="0" stopColor="var(--wax-light)" />
          <stop offset=".8" stopColor="var(--wax-deep)" />
        </radialGradient>
        {HALVES.map((h) => (
          <clipPath key={h.side} id={`${id}${h.side}`}>
            <path d={h.clip} />
          </clipPath>
        ))}
      </defs>
      <g transform="translate(19 0)">
        {HALVES.map((h) => (
          <g key={h.side} transform={h.move}>
            <g clipPath={`url(#${id}${h.side})`}>
              <path d={WAX} fill={`url(#${id}w)`} />
              <circle cx="47" cy="47" r="29" fill="none" stroke="var(--wax-ring)" strokeOpacity=".45" strokeWidth="3.5" />
              <text className="script" x="47" y="62" fontSize="46" textAnchor="middle" fill="var(--wax-ink)">{initial}</text>
            </g>
          </g>
        ))}
      </g>
      <text className="mono" x="66" y="109" fontSize="12" fontWeight="800" letterSpacing="1" textAnchor="middle" fill="var(--wax-caption)">ABIERTA EN {code}</text>
    </svg>
  )
}

/** The top of the airmail paper: where and when it was written, and the stamp of the induction that receives it. */
export function AirHead({ date, code }: { date: string; code: string }) {
  return (
    <div className="air-head">
      <p className="mono">
        Javeriana, Bogotá
        <br />
        {date}
      </p>
      <PostageStamp code={code} />
    </div>
  )
}
