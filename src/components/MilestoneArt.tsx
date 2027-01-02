import type { ReactNode } from 'react'
import type { MilestoneKey } from '../lib/milestones'

// The engraved drawing of each milestone, in a box of 100 × 70 and in one ink (currentColor): what goes in the middle of its stamp on the
// suitcase. The ones of the coordis are not here: they carry the logo of their committee.

const PAPER = 'var(--ms-hole)'
const n = (v: number) => Math.round(v * 10) / 10
const at = (cx: number, cy: number, r: number, degrees: number) => `${n(cx + r * Math.cos((degrees * Math.PI) / 180))} ${n(cy + r * Math.sin((degrees * Math.PI) / 180))}`

/** A fan of fine rays behind a drawing, as engraved on a postage stamp. */
const rays = (cx: number, cy: number, count: number, from: number, to: number, opacity = 0.3) => (
  <path d={Array.from({ length: count }, (_, i) => `M${at(cx, cy, from, 180 + (i * 180) / (count - 1))}L${at(cx, cy, to, 180 + (i * 180) / (count - 1))}`).join('')} stroke="currentColor" strokeWidth=".7" opacity={opacity} />
)
const burst = (cx: number, cy: number, count: number, from: number, to: number, opacity = 0.22) => (
  <path d={Array.from({ length: count }, (_, i) => `M${at(cx, cy, from, (i * 360) / count)}L${at(cx, cy, to, (i * 360) / count)}`).join('')} stroke="currentColor" strokeWidth=".6" opacity={opacity} />
)
const star = (x: number, y: number, r: number) => (
  <path d={`M${Array.from({ length: 10 }, (_, i) => at(x, y, i % 2 ? r * 0.45 : r, -90 + i * 36)).join('L')}Z`} fill="currentColor" />
)
const ground = (y = 65) => <path d={`M8 ${y}H92M18 ${y + 4}H82`} stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
const line = (d: string, width = 2, extra: { fill?: string; opacity?: number; dash?: string } = {}) => (
  <path d={d} fill={extra.fill ?? 'none'} stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={extra.opacity} strokeDasharray={extra.dash} />
)
/** The shape with a light wash of the ink inside, then its outline. */
const washed = (d: string, width = 2.2, wash = 0.17) => (
  <>
    <path d={d} fill="currentColor" opacity={wash} />
    {line(d, width)}
  </>
)
const solid = (d: string) => <path d={d} fill="currentColor" />
const dot = (cx: number, cy: number, r: number) => <circle cx={cx} cy={cy} r={r} fill="currentColor" />
const ring = (cx: number, cy: number, r: number, width = 2, extra: { fill?: string; dash?: string; opacity?: number } = {}) => (
  <circle cx={cx} cy={cy} r={r} fill={extra.fill ?? 'none'} stroke="currentColor" strokeWidth={width} strokeDasharray={extra.dash} opacity={extra.opacity} />
)
/** Head and shoulders of one person. */
const bust = (x: number, y: number, r: number) => (
  <>
    <circle cx={x} cy={y} r={r} fill={PAPER} stroke="currentColor" strokeWidth="1.8" />
    <path d={`M${x - r * 1.9} ${y + r * 3.1}C${x - r * 1.9} ${y + r * 0.7} ${x + r * 1.9} ${y + r * 0.7} ${x + r * 1.9} ${y + r * 3.1}Z`} fill={PAPER} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </>
)
const PLANE = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'
const plane = (x: number, y: number, size: number, turn: number) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size}) translate(-11.5 -12)`}>{solid(PLANE)}</g>
)

const VEST = 'M36 7L43 7L50 28L57 7L64 7C64 20 68 28 78 31L76 63Q63 68 50 63Q37 68 24 63L22 31C32 28 36 20 36 7Z'
const HOODIE = 'M39 15L24 22L11 52L21 57L29 39V66H71V39L79 57L89 52L76 22L61 15C58 21 42 21 39 15Z'
const FLAME = 'M50 5C58 20 73 27 71 45C70 59 61 67 50 67C39 67 29 59 29 45C29 35 37 31 39 20C45 26 45 33 48 35C54 29 55 17 50 5Z'
const HOUSE = 'M24 32L50 11L76 32V65H24Z'
const BOOK = 'M50 17C40 9 22 9 9 15V60C22 54 40 54 50 62C60 54 78 54 91 60V15C78 9 60 9 50 17Z'

const flag = (x: number, y: number) => (
  <>
    {line(`M${x} ${y + 12}V${y}`, 1.4)}
    {solid(`M${x} ${y}L${x + 10} ${y + 3}L${x} ${y + 6}Z`)}
  </>
)

export const MILESTONE_ART: Partial<Record<MilestoneKey, ReactNode>> = {
  // the vest of the first induction
  vest: (
    <>
      {rays(50, 44, 23, 34, 50)}
      {washed(VEST)}
      {line('M50 28V64', 1.6)}
      {line('M29 45H42V56H29ZM58 45H71V56H58ZM29 48.5H42M58 48.5H71', 1.3)}
      {solid('M24 38H41V41.5H24ZM59 38H76V41.5H59Z')}
      {ring(38, 29, 4, 1.2, { fill: PAPER })}
      {star(38, 29, 3)}
      {[32, 35.5, 39].map((y) => <circle key={y} cx="50" cy={y} r="1.1" fill="currentColor" />)}
      {star(12, 20, 3.2)}
      {star(88, 16, 2.6)}
    </>
  ),
  // the hoodie of the second one
  hoodie: (
    <>
      {rays(50, 44, 23, 36, 50)}
      {washed('M37 16C36 3 64 3 63 16C60 25 40 25 37 16Z', 2, 0.25)}
      <ellipse cx="50" cy="14.5" rx="8.5" ry="6" fill={PAPER} stroke="currentColor" strokeWidth="1.4" />
      {washed(HOODIE)}
      {line('M37 52H63L68 62H32Z', 1.5)}
      {line('M45 22V35M55 22V35', 1.3)}
      {dot(45, 36.5, 1.7)}
      {dot(55, 36.5, 1.7)}
      {line('M14 47L24 52M86 47L76 52', 1.4)}
      {line(Array.from({ length: 13 }, (_, i) => `M${32 + i * 3} 63V66`).join(''), 0.8)}
      <text x="50" y="47" textAnchor="middle" fontSize="10" fontWeight="900" letterSpacing="1" className="stamp-text" fill="currentColor">PUJ</text>
    </>
  ),
  // a well-travelled suitcase
  traveller: (
    <>
      <ellipse cx="50" cy="38" rx="46" ry="20" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3.5" opacity=".7" transform="rotate(-14 50 38)" />
      {line('M41 20V12Q41 8 45 8H55Q59 8 59 12V20', 3)}
      {washed('M25 20H75Q80 20 80 25V58Q80 63 75 63H25Q20 63 20 58V25Q20 20 25 20Z')}
      {line('M32 20V63M68 20V63', 2.4)}
      {ring(50, 33, 6.5, 1.5, { fill: PAPER })}
      {star(50, 33, 4)}
      {line('M40 46H55V55H40Z', 1.4, { fill: PAPER })}
      {line('M43 49H52M43 52H50', 0.9)}
      {ring(60, 47, 4, 1.3, { fill: PAPER })}
      {dot(29, 66, 3)}
      {dot(71, 66, 3)}
      {plane(89, 20, 0.62, 62)}
    </>
  ),
  // a crown over a laurel
  legend: (
    <>
      {burst(50, 30, 28, 22, 34)}
      {washed('M27 42L22 16L38 30L50 9L62 30L78 16L73 42Z', 2.4, 0.24)}
      {washed('M27 45H73V53H27Z', 2)}
      {[22, 50, 78].map((x) => <circle key={x} cx={x} cy={x === 50 ? 8 : 15} r="3" fill="currentColor" />)}
      {[36, 50, 64].map((x) => <circle key={x} cx={x} cy="49" r="1.8" fill="currentColor" />)}
      {line('M12 40C12 56 28 68 47 67M88 40C88 56 72 68 53 67', 1.3)}
      {[[12, 44, -70], [15, 52, -46], [22, 59, -30], [32, 64, -14]].map(([x, y, a]) => (
        <g key={x}>
          <ellipse cx={x - 2} cy={y - 1} rx="5" ry="2.4" transform={`rotate(${a + 100} ${x - 2} ${y - 1})`} fill="currentColor" />
          <ellipse cx={102 - x} cy={y - 1} rx="5" ry="2.4" transform={`rotate(${80 - a} ${102 - x} ${y - 1})`} fill="currentColor" />
        </g>
      ))}
    </>
  ),
  runner: (
    <>
      {rays(50, 62, 21, 34, 58, 0.25)}
      <circle cx="61" cy="11" r="7" fill="currentColor" />
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M56 22L47 40" strokeWidth="10" />
        <path d="M56 24L70 33L80 27M53 24L39 22L33 33" strokeWidth="5" />
        <path d="M47 40L61 49L57 61M47 40L36 53L20 54" strokeWidth="7" />
      </g>
      {line('M8 20H28M4 30H24M10 40H26', 1.6)}
      {ground(66)}
    </>
  ),
  base: (
    <>
      {rays(50, 58, 19, 30, 52, 0.25)}
      {star(18, 14, 4)}
      {star(84, 20, 3)}
      {star(72, 8, 2.4)}
      {flag(50, 3)}
      {washed('M50 14L16 61H84Z', 2)}
      {line('M50 14L68 61M50 31L37 61H63Z', 2)}
      {line('M70 60L56 24M73 60L62 34M76 60L68 45', 0.7, { opacity: 0.6 })}
      {ground(65)}
    </>
  ),
  bothsides: (
    <>
      {line(Array.from({ length: 13 }, (_, i) => `M2 ${5 + i * 5}H98`).join(''), 0.4, { opacity: 0.22 })}
      {solid('M12 22H62V10L92 27L62 44V32H12Z')}
      <path d="M88 46H38V34L8 51L38 68V56H88Z" fill={PAPER} stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      {line(Array.from({ length: 8 }, (_, i) => `M${40 + i * 6} 55L${45 + i * 6} 47`).join(''), 0.9)}
    </>
  ),
  // the scales of a fair judge
  judge: (
    <>
      {rays(50, 22, 17, 16, 30, 0.35)}
      {line('M50 12V60', 3.2)}
      {line('M22 20Q50 14 78 20', 2.6)}
      {solid('M34 60H66L70 66H30Z')}
      {ring(50, 11, 4, 2, { fill: PAPER })}
      {dot(50, 11, 1.6)}
      {line('M22 20L11 44M22 20L33 44M78 20L67 44M78 20L89 44', 1.1)}
      {washed('M9 44H35C35 52 29 55 22 55C15 55 9 52 9 44Z', 1.8, 0.25)}
      {washed('M65 44H91C91 52 85 55 78 55C71 55 65 52 65 44Z', 1.8, 0.25)}
      {star(15, 12, 3)}
      {star(85, 12, 3)}
    </>
  ),
  // a house with every window taken
  fullhouse: (
    <>
      {rays(50, 32, 19, 28, 44, 0.25)}
      {washed(HOUSE)}
      {line('M17 37L50 9L83 37', 3)}
      {flag(50, -1)}
      {line('M43 65V47Q43 43 47 43H53Q57 43 57 47V65', 1.8, { fill: PAPER })}
      {line('M29 39H40V50H29ZM60 39H71V50H60Z', 1.5, { fill: PAPER })}
      {[34.5, 65.5].map((x) => (
        <g key={x}>
          {dot(x, 43, 2.4)}
          {solid(`M${x - 4.5} 50C${x - 4.5} 44.5 ${x + 4.5} 44.5 ${x + 4.5} 50Z`)}
        </g>
      ))}
      {bust(11, 49, 4.6)}
      {bust(89, 49, 4.6)}
      {ground(65)}
    </>
  ),
  // the wheel of the captain
  captain: (
    <>
      {line(Array.from({ length: 8 }, (_, i) => `M${at(50, 35, 6, i * 45)}L${at(50, 35, 31, i * 45)}`).join(''), 3.2)}
      {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={n(50 + 32 * Math.cos((i * Math.PI) / 4))} cy={n(35 + 32 * Math.sin((i * Math.PI) / 4))} r="3.4" fill="currentColor" />)}
      {ring(50, 35, 21, 5.5)}
      <circle cx="50" cy="35" r="21" fill="none" stroke={PAPER} strokeWidth="1" strokeDasharray="3 3" />
      {ring(50, 35, 8, 2.4, { fill: PAPER })}
      {star(50, 35, 5)}
      {line('M4 60q6 -5 12 0t12 0M72 60q6 -5 12 0t12 0M8 67q6 -5 12 0t12 0M68 67q6 -5 12 0t12 0', 1.2)}
    </>
  ),
  // a chameleon on its branch
  chameleon: (
    <>
      {line('M4 58Q46 50 96 60', 3.2)}
      {washed('M14 62C8 60 8 52 15 52C17 57 16 60 14 62Z', 1.2, 0.3)}
      {washed('M88 58C88 50 95 47 97 50C97 56 93 59 88 58Z', 1.2, 0.3)}
      {washed('M30 45C27 27 43 17 59 21C66 23 69 15 78 17C88 19 93 30 92 37L79 40C70 48 55 51 42 49C36 49 31 48 30 45Z', 2.2, 0.2)}
      {line('M31 45C17 48 8 38 14 29C19 21 31 24 31 33C31 40 22 42 20 36C19 32 23 30 25 33', 3.2)}
      {line('M44 48L39 55M39 55L34 56M39 55L43 57M64 47L68 54M68 54L63 56M68 54L73 55', 2.6)}
      {ring(79, 28, 6, 1.8, { fill: PAPER })}
      {dot(80.5, 28, 2.4)}
      {line('M92 35Q86 37 80 36', 1.3)}
      {[[42, 30], [50, 26], [58, 28], [47, 38], [56, 40], [65, 36], [38, 40]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="currentColor" opacity=".55" />)}
      {line('M34 27L37 22L41 24L45 19L50 22L55 18', 1.2)}
    </>
  ),
  // the six committees joined
  allsix: (
    <>
      {burst(50, 35, 36, 30, 42)}
      {line(`M${Array.from({ length: 6 }, (_, i) => at(50, 35, 27, -90 + i * 60)).join('L')}Z`, 2)}
      {line(Array.from({ length: 3 }, (_, i) => `M${at(50, 35, 27, -90 + i * 60)}L${at(50, 35, 27, 90 + i * 60)}`).join(''), 0.9)}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <circle cx={n(50 + 27 * Math.cos(((-90 + i * 60) * Math.PI) / 180))} cy={n(35 + 27 * Math.sin(((-90 + i * 60) * Math.PI) / 180))} r="7" fill={PAPER} stroke="currentColor" strokeWidth="2.2" />
          <circle cx={n(50 + 27 * Math.cos(((-90 + i * 60) * Math.PI) / 180))} cy={n(35 + 27 * Math.sin(((-90 + i * 60) * Math.PI) / 180))} r="3" fill="currentColor" />
        </g>
      ))}
      {ring(50, 35, 9, 2, { fill: PAPER })}
      {star(50, 35, 6.5)}
    </>
  ),
  // two rings that cross
  doubleshift: (
    <>
      {rays(50, 58, 21, 38, 52, 0.25)}
      {ring(38, 36, 20, 6)}
      {ring(62, 36, 20, 6)}
      <circle cx="38" cy="36" r="20" fill="none" stroke={PAPER} strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="62" cy="36" r="20" fill="none" stroke={PAPER} strokeWidth="1" strokeDasharray="3 3" />
      {star(38, 36, 6)}
      {star(62, 36, 6)}
      {star(50, 8, 4)}
      {ground(64)}
    </>
  ),
  firstwin: (
    <>
      {rays(50, 66, 19, 34, 56, 0.25)}
      {Array.from({ length: 6 }, (_, i) => Array.from({ length: 4 }, (_, j) => {
        const y = (column: number) => n(12 + j * 9 + Math.sin(column * 1.1) * 4)
        const d = `M${28 + i * 10} ${y(i)}L${38 + i * 10} ${y(i + 1)}V${n(y(i + 1) + 9)}L${28 + i * 10} ${n(y(i) + 9)}Z`
        return <path key={`${i}-${j}`} d={d} fill={(i + j) % 2 ? PAPER : 'currentColor'} stroke="currentColor" strokeWidth=".9" />
      }))}
      {line('M26 8V66', 3.4)}
      {dot(26, 6, 3.4)}
      {line('M10 66H52M18 70H44', 1.2)}
    </>
  ),
  // a winning streak on fire
  streak: (
    <>
      {burst(50, 40, 32, 30, 44)}
      {washed(FLAME, 2.4, 0.22)}
      {solid('M50 37C55 45 61 47 60 55C59 61 55 63 50 63C45 63 40 60 40 54C40 49 45 47 45 42C48 45 49 46 50 47C52 44 52 41 50 37Z')}
      {washed('M17 30C23 38 28 42 26 51C25 57 21 59 17 59C12 59 9 55 9 50C9 43 17 40 17 30Z', 1.8, 0.25)}
      {washed('M83 30C89 40 91 43 91 50C91 55 88 59 83 59C79 59 75 57 74 51C72 42 79 38 83 30Z', 1.8, 0.25)}
      {ground(66)}
    </>
  ),
  podium: (
    <>
      {rays(50, 40, 21, 18, 46, 0.35)}
      {star(50, 12, 9)}
      {washed('M36 30H64V65H36Z', 1.8, 0.2)}
      {line('M10 44H36V65H10ZM64 50H90V65H64Z', 1.8)}
      <g className="stamp-text" fill="currentColor" textAnchor="middle" fontWeight="900">
        <text x="50" y="53" fontSize="17">1</text>
        <text x="23" y="60" fontSize="13">2</text>
        <text x="77" y="62" fontSize="11">3</text>
      </g>
      {ground(66)}
    </>
  ),
  // the cup
  champion: (
    <>
      {burst(50, 28, 36, 24, 40, 0.3)}
      {washed('M32 8H68V24C68 39 60 47 50 47C40 47 32 39 32 24Z', 2.4, 0.22)}
      {line('M32 13H22C21 27 27 32 35 33M68 13H78C79 27 73 32 65 33', 2.8)}
      {solid('M46 47H54L56 56H44Z')}
      {washed('M36 56H64V65H36Z', 2, 0.35)}
      {star(50, 24, 9)}
      {line('M30 11H70', 1)}
      {star(12, 44, 4)}
      {star(88, 44, 4)}
      {star(84, 10, 2.6)}
      {star(16, 10, 2.6)}
      {ground(66)}
    </>
  ),
  // the megaphone of the barra
  barra: (
    <>
      {washed('M16 30L50 13V57L16 41Z', 2.4, 0.22)}
      <ellipse cx="50" cy="35" rx="5.5" ry="22" fill={PAPER} stroke="currentColor" strokeWidth="2.4" />
      <ellipse cx="50" cy="35" rx="2.2" ry="9" fill="currentColor" />
      {line('M10 30H16V41H10Z', 2, { fill: PAPER })}
      {line('M26 45L30 63Q31 66 35 65L38 64Q40 63 39 60L36 49', 2.6)}
      {line('M63 25Q69 35 63 45M71 18Q81 35 71 52M79 11Q93 35 79 59', 2.6)}
      {star(14, 12, 3.4)}
      {star(25, 7, 2.2)}
      {dot(11, 55, 1.8)}
      {dot(18, 61, 2.4)}
    </>
  ),
  // the question
  pregunta: (
    <>
      {rays(50, 40, 25, 40, 52, 0.25)}
      {washed('M24 6H76Q86 6 86 16V44Q86 54 76 54H48L30 68L34 54H24Q14 54 14 44V16Q14 6 24 6Z', 2.4)}
      {line('M19 14Q19 11 24 11H76Q81 11 81 15', 0.9, { opacity: 0.7 })}
      {line('M39 23C39 11 62 11 62 23C62 31 50 30 50 39', 6)}
      {dot(50, 47, 3.8)}
      {star(25, 32, 4)}
      {star(74, 40, 3)}
    </>
  ),
  // two dice
  minijuego: (
    <>
      {burst(50, 35, 32, 30, 44)}
      <g transform="rotate(-13 31 40)">
        <rect x="14" y="23" width="34" height="34" rx="7" fill={PAPER} stroke="currentColor" strokeWidth="2.6" />
        {[[22, 31], [40, 31], [31, 40], [22, 49], [40, 49]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.2" fill="currentColor" />)}
      </g>
      <g transform="rotate(15 69 28)">
        <rect x="54" y="13" width="30" height="30" rx="6" fill="currentColor" />
        {[[61, 20], [69, 28], [77, 36]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill={PAPER} />)}
      </g>
      {line('M62 55L70 60M72 50L84 53M52 62L55 68', 2)}
      {star(46, 9, 3.4)}
      {ground(68)}
    </>
  ),
  // a broom that sweeps the three of them
  sweep: (
    <>
      {line('M78 3L47 38', 4.4)}
      {washed('M37 32L55 48L42 66Q24 70 10 58Z', 2.2, 0.24)}
      {line('M36 38L18 59M41 42L26 64M47 46L36 66', 1.1)}
      {line('M35 30L57 50', 4)}
      {star(68, 46, 5)}
      {star(82, 36, 4.2)}
      {star(90, 22, 3.4)}
      <text x="75" y="64" textAnchor="middle" fontSize="16" fontWeight="900" letterSpacing="1" className="stamp-text" fill="currentColor">3-0</text>
      {ground(69)}
    </>
  ),
  // down first, then all the way up
  comeback: (
    <>
      {line('M8 8V62H94', 1.8)}
      {line(Array.from({ length: 5 }, (_, i) => `M8 ${16 + i * 10}H92`).join(''), 0.5, { opacity: 0.35 })}
      <path d="M12 26L28 50L43 40L56 53L84 17L84 62L12 62Z" fill="currentColor" opacity=".14" />
      {line('M12 26L28 50L43 40L56 53L82 20', 4.4)}
      {solid('M90 9L87 28L73 16Z')}
      {[[12, 26], [28, 50], [43, 40], [56, 53]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.4" fill={PAPER} stroke="currentColor" strokeWidth="2" />)}
      {star(46, 14, 5)}
    </>
  ),
  // a stopwatch on time
  punctual: (
    <>
      {burst(50, 40, 32, 30, 42)}
      {line('M44 6H56M50 6V13M71 17L76 12', 3.4)}
      {ring(50, 40, 27, 3.4, { fill: PAPER })}
      {ring(50, 40, 22.5, 0.9)}
      {line(Array.from({ length: 12 }, (_, i) => `M${at(50, 40, 18.5, i * 30)}L${at(50, 40, 21.5, i * 30)}`).join(''), 1.6)}
      {line('M50 40V25M50 40L61 46', 3)}
      {dot(50, 40, 3)}
      {ring(75, 56, 11, 0, { fill: 'currentColor' })}
      <path d="M69.5 56L73.5 60L81 52" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {line('M6 30H17M3 40H15M6 50H17', 1.6)}
    </>
  ),
  // the stamp of the border and the ink it leaves
  stamps: (
    <>
      {ring(50, 11, 8, 2.2, { fill: PAPER })}
      {dot(50, 11, 3.4)}
      {washed('M45 18L42 32H58L55 18Z', 2, 0.25)}
      {washed('M28 32H72V43H28Z', 2.2, 0.3)}
      {solid('M25 45H75V49H25Z')}
      <ellipse cx="50" cy="61" rx="29" ry="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4 2.5" />
      <ellipse cx="50" cy="61" rx="21" ry="5.5" fill="none" stroke="currentColor" strokeWidth=".9" />
      {star(50, 61, 4)}
      {line('M15 40L21 43M85 40L79 43M14 52L21 52M86 52L79 52', 1.6)}
    </>
  ),
  // a passport covered in stamps
  stamps25: (
    <>
      {washed('M26 5H68Q73 5 73 10V61Q73 66 68 66H26Z', 2.4, 0.24)}
      {line('M32 5V66', 1.4)}
      {ring(53, 30, 12.5, 1.8, { fill: PAPER })}
      <ellipse cx="53" cy="30" rx="5.5" ry="12.5" fill="none" stroke="currentColor" strokeWidth="1" />
      {line('M40.5 30H65.5M43 23H63M43 37H63', 1)}
      {line('M41 51H65M45 57H61', 2.2)}
      <g transform="rotate(-14 82 48)">
        {ring(80, 50, 13, 2.2, { fill: PAPER })}
        {ring(80, 50, 9, 0.9, { dash: '2 2' })}
        {star(80, 50, 5)}
      </g>
      <g transform="rotate(12 17 22)">
        <rect x="6" y="14" width="23" height="16" rx="2" fill={PAPER} stroke="currentColor" strokeWidth="1.8" />
        {plane(17.5, 22, 0.55, 90)}
      </g>
    </>
  ),
  // the compass of who has been everywhere
  explorer: (
    <>
      {ring(50, 36, 30, 2.2)}
      {ring(50, 36, 26, 0.8, { dash: '1.5 3' })}
      {line(`M${at(50, 36, 24, 45)}L${at(50, 36, 24, 225)}M${at(50, 36, 24, 135)}L${at(50, 36, 24, 315)}`, 1.2)}
      {solid('M50 8L55 31L50 36ZM78 36L55 41L50 36ZM50 64L45 41L50 36ZM22 36L45 31L50 36Z')}
      <path d="M50 8L45 31L50 36ZM78 36L55 31L50 36ZM50 64L55 41L50 36ZM22 36L45 41L50 36Z" fill={PAPER} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      {ring(50, 36, 3.4, 1.6, { fill: PAPER })}
      <text x="50" y="5" textAnchor="middle" fontSize="8" fontWeight="900" className="stamp-text" fill="currentColor">N</text>
      {star(12, 14, 3)}
      {star(88, 58, 3)}
    </>
  ),
  // an open book with no room left
  stamps50: (
    <>
      {washed(BOOK, 2.4, 0.12)}
      {line('M50 17V62', 1.6)}
      {line('M9 64C22 58 40 58 50 66C60 58 78 58 91 64', 1.6)}
      {[[21, 24, 7.5], [39, 30, 6.5], [24, 44, 6.5], [40, 47, 5], [62, 26, 6.5], [79, 25, 6], [65, 45, 7.5], [82, 43, 5.5]].map(([x, y, r], i) => (
        <g key={`${x}${y}`}>
          {i % 3 === 1 ? line(`M${x - r} ${y - r * 0.8}H${x + r}V${y + r * 0.8}H${x - r}Z`, 1.4, { fill: PAPER }) : ring(x, y, r, 1.5, { fill: PAPER })}
          {star(x, y, r * 0.5)}
        </g>
      ))}
    </>
  ),
  // a letter and the quill that wrote it
  letter: (
    <>
      {rays(42, 44, 19, 32, 46, 0.25)}
      {washed('M12 26H70V63H12Z', 2.4, 0.14)}
      {line('M12 26L41 48L70 26M12 63L33 42M70 63L49 42', 1.6)}
      {ring(41, 48, 6.5, 0, { fill: 'currentColor' })}
      <path d="M38 48L40.5 50.5L45 45.5" fill="none" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {washed('M93 3C74 6 62 22 60 40C72 38 88 24 93 3Z', 2, 0.35)}
      {line('M92 5C78 18 66 32 55 52', 1.6)}
      {line('M70 27L80 27M66 33L74 33M77 20L86 19', 1)}
    </>
  ),
  // the hourglass of the time capsule
  capsule: (
    <>
      {burst(50, 35, 32, 28, 42)}
      {line('M28 7H72M28 63H72', 5)}
      {washed('M33 10C33 27 47 30 47 35C47 40 33 43 33 60H67C67 43 53 40 53 35C53 30 67 27 67 10Z', 2.2, 0.1)}
      {solid('M37 20H63C60 27 53 29 50 33C47 29 40 27 37 20Z')}
      {solid('M36 59C38 51 45 48 50 48C55 48 62 51 64 59Z')}
      {line('M50 34V46', 1.4, { dash: '1.5 2.5' })}
      {line('M30 10V60M70 10V60', 1.8)}
      {star(13, 22, 3.6)}
      {star(87, 48, 3.6)}
      {star(86, 16, 2.4)}
    </>
  ),
  // good company
  company: (
    <>
      {rays(50, 38, 23, 30, 48, 0.28)}
      {bust(24, 31, 8)}
      {bust(76, 31, 8)}
      {bust(50, 27, 11)}
      {star(50, 7, 4.5)}
      {ground(65)}
    </>
  ),
  // everybody
  crowd: (
    <>
      {rays(50, 26, 25, 22, 40, 0.28)}
      {[[22, 14], [38, 10], [54, 14], [70, 10], [84, 16]].map(([x, y]) => <g key={x}>{bust(x, y, 4.6)}</g>)}
      {[[15, 30], [33, 28], [51, 31], [68, 28], [86, 31]].map(([x, y]) => <g key={x}>{bust(x, y, 5.4)}</g>)}
      {[[25, 48], [50, 46], [75, 48]].map(([x, y]) => <g key={x}>{bust(x, y, 6.6)}</g>)}
      {ground(68)}
    </>
  ),
  // two who meet again
  reunion: (
    <>
      {burst(50, 24, 28, 14, 24, 0.35)}
      {bust(25, 31, 9.5)}
      {bust(75, 31, 9.5)}
      {solid('M50 35C39 28 38 19 43.5 17C47 15.8 49.3 18 50 20C50.7 18 53 15.8 56.5 17C62 19 61 28 50 35Z')}
      {line('M30 10C40 -1 60 -1 70 10', 2, { dash: '4 4' })}
      {solid('M73 13L66 11L72 5Z')}
      {line('M42 58Q50 52 58 58', 2.4)}
      {ground(65)}
    </>
  ),
}
