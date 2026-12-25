import type { CSSProperties } from 'react'

const stop = (offset: number, c: string) => <stop offset={offset} style={{ stopColor: c } as CSSProperties} />

/** Where the medal hangs: the lowest point of the ring, in the 200-wide drawing of the ribbon. */
export const RING_BOTTOM = 177

// The clasp, the ribbon and the ring of the real Cruz San Pedro Claver (yellow, white and the sky blue of the medal; folded into the ring): the
// Cruz and the insignias of the careers hang from exactly the same one. Drawn in a box 200 wide; `uid` keeps its ids apart from other medals.
export default function MedalRibbon({ uid }: { uid: string }) {
  const metal = `url(#rm${uid})`
  return (
    <g>
      <defs>
        <linearGradient id={`rm${uid}`} gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="170" y2="330">
          {stop(0, 'var(--foil-b)')}
          {stop(0.3, 'var(--foil-d)')}
          {stop(0.6, 'var(--foil-c)')}
          {stop(0.82, 'var(--foil-d)')}
          {stop(1, 'var(--foil-c)')}
        </linearGradient>
        <linearGradient id={`rs${uid}`} x1="0" y1="0" x2="1" y2="0">
          {stop(0, 'rgba(0, 0, 0, .24)')}
          {stop(0.16, 'rgba(0, 0, 0, 0)')}
          {stop(0.46, 'rgba(255, 255, 255, .24)')}
          {stop(0.8, 'rgba(0, 0, 0, 0)')}
          {stop(1, 'rgba(0, 0, 0, .24)')}
        </linearGradient>
        <pattern id={`rg${uid}`} width="3" height="2.6" patternUnits="userSpaceOnUse">
          <rect width="3" height="1" fill="rgba(0, 0, 0, .09)" />
        </pattern>
        <clipPath id={`rc${uid}`}>
          <path d="M38 34H162L156 99L127 157H73L44 99Z" />
        </clipPath>
      </defs>

      {/* the ribbon: three stripes that come together where it folds into the ring */}
      <g clipPath={`url(#rc${uid})`}>
        <path d="M38 34H79.3L81.3 99L91 157H73L44 99Z" style={{ fill: 'var(--puj-yellow)' }} />
        <path d="M79.3 34H120.7L118.7 99L109 157H91L81.3 99Z" style={{ fill: 'var(--puj-white)' }} />
        <path d="M120.7 34H162L156 99L127 157H109L118.7 99Z" style={{ fill: 'var(--cruz-celeste)' }} />
        <rect x="36" y="34" width="128" height="124" fill={`url(#rg${uid})`} />
        <rect x="36" y="34" width="128" height="124" fill={`url(#rs${uid})`} />
        <rect x="36" y="34" width="128" height="7" fill="black" fillOpacity=".16" />
      </g>
      <path d="M38 34L44 99L73 157H127L156 99L162 34" fill="none" stroke="black" strokeOpacity=".22" strokeWidth="1" />

      {/* the clasp: a golden bar with its slot */}
      <rect x="34.5" y="4" width="131" height="33" rx="3" fill={metal} stroke="var(--foil-a)" strokeWidth="1.1" />
      <rect x="37.5" y="7" width="125" height="27" rx="2" fill="none" stroke="white" strokeOpacity=".45" strokeWidth="1" />
      <rect x="47" y="14.5" width="106" height="11" rx="2" fill="black" fillOpacity=".58" stroke="var(--foil-a)" strokeWidth=".9" />
      <path d="M72 21H144" stroke="var(--foil-c)" strokeOpacity=".8" strokeWidth="1.6" strokeLinecap="round" />

      {/* the ring that holds the medal */}
      <path d="M73 153C73 170 86 177 100 177S127 170 127 153" fill="none" stroke="var(--foil-a)" strokeWidth="7.4" strokeLinecap="round" />
      <path d="M73 153C73 170 86 177 100 177S127 170 127 153" fill="none" stroke={metal} strokeWidth="5.4" strokeLinecap="round" />
    </g>
  )
}
