import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { gapText, type Gap } from '../lib/gaps'

const SHOWN = 4 // names seen before «+N más» (five are shown whole: a «+1» would save nothing)

function Tile({ gap }: { gap: Gap }) {
  const [all, setAll] = useState(false)
  const names = gap.names ?? []
  const shown = all || names.length <= SHOWN + 1 ? names : names.slice(0, SHOWN)
  return (
    <li className="gap-tile">
      <b className="gap-count">{gap.count ?? <CircleAlert size={18} aria-hidden="true" />}</b>
      <div className="gap-body">
        <span className="gap-label">{gap.label}</span>
        {names.length > 0 && (
          <ul className="gap-names">
            {shown.map((n, i) => <li key={`${n}-${i}`}>{n}</li>)}
            {shown.length < names.length && (
              <li className="gap-rest">
                <button type="button" className="ghost gap-more" onClick={() => setAll(true)} aria-label={`Ver los ${names.length}`}>+{names.length - shown.length} más</button>
              </li>
            )}
          </ul>
        )}
        {gap.hint && <small className="gap-hint">{gap.hint}</small>}
      </div>
    </li>
  )
}

function Group({ tone, title, gaps }: { tone: 'block' | 'soft'; title: string; gaps: Gap[] }) {
  if (gaps.length === 0) return null
  return (
    <section className={`gap-group ${tone}`}>
      <p className="gap-title"><CircleAlert size={15} aria-hidden="true" /> {title}</p>
      <ul className="gap-tiles">{gaps.map((g) => <Tile key={gapText(g)} gap={g} />)}</ul>
    </section>
  )
}

/** What a step still lacks, as small tiles: first what keeps the carrera from being enabled (red), then the rest (amber). */
export default function StepGaps({ gaps, titles }: { gaps: Gap[]; titles?: { block: string; soft: string; softAlone?: string } }) {
  const must = gaps.filter((g) => g.blocking)
  const words = titles ?? { block: 'Impide habilitar la carrera', soft: 'Recomendado', softAlone: 'Por completar' } // the Radar says other things: its tiles are about what happens now
  return (
    <div className="gaps">
      <Group tone="block" title={words.block} gaps={must} />
      <Group tone="soft" title={must.length ? words.soft : (words.softAlone ?? words.soft)} gaps={gaps.filter((g) => !g.blocking)} />
    </div>
  )
}
