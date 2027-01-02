import { useState, type CSSProperties } from 'react'
import { earnedCount, milestoneGroups, type Milestone, type MilestoneFamily, type MilestoneTab } from '../lib/milestones'
import MilestoneSticker from './MilestoneSticker'
import SealModal from './SealModal'

// All the milestones, in a window opened from the suitcase of the passport: what has been earned, what is on its way (the closest first) and what
// has not started, each with how it is won. Tapping one shows its sticker big.
const INKS: Record<MilestoneFamily, string> = {
  journey: 'var(--ink-1)', role: 'var(--ink-3)', lead: 'var(--stamp-gold)', committees: 'var(--ink-4)', passport: 'var(--ink-2)', glory: 'var(--stamp-gold)', flops: 'var(--ink-2)', memory: 'var(--ink-5)',
}

const TABS: { key: MilestoneTab; label: string; empty: string }[] = [
  { key: 'earned', label: 'Ganados', empty: 'Todavía no has ganado ninguno.' },
  { key: 'started', label: 'En camino', empty: 'No tienes ninguno a medias: mira los que están por ganar.' },
  { key: 'todo', label: 'Por ganar', empty: 'Ya empezaste todos.' },
]

export default function MilestonesWindow({ milestones, onOpen, onClose }: { milestones: Milestone[]; onOpen: (milestone: Milestone) => void; onClose: () => void }) {
  const groups = milestoneGroups(milestones)
  const [tab, setTab] = useState<MilestoneTab>(groups.started.length ? 'started' : groups.todo.length ? 'todo' : 'earned')
  const list = groups[tab]
  return (
    <SealModal eyebrow="Tu colección" title="Tus hitos" subtitle={`${earnedCount(milestones)} de ${milestones.length} ganados`} accent="var(--sticker-blue)" compact className="pp-window ms-window" backdropClassName="over-passport" closeLabel="Cerrar" onClose={onClose}>
      <div className="ms-tabs" role="group" aria-label="Qué hitos ver">
        {TABS.map((t) => (
          <button key={t.key} type="button" className="ms-tab" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label} · {groups[t.key].length}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="ms-empty">{TABS.find((t) => t.key === tab)!.empty}</p>
      ) : (
        <ul className="ms-list" key={tab}>
          {list.map((m) => (
            <li key={m.key}>
              <button type="button" className="ms-row" aria-haspopup="dialog" style={{ '--fam': INKS[m.family] } as CSSProperties} onClick={() => onOpen(m)}>
                <MilestoneSticker milestone={m} size={46} />
                <span className="ms-text">
                  <span className="ms-name">{m.name}</span>
                  <span className="ms-how">{m.earned ? m.what : m.how}</span>
                  {!m.earned && m.need > 1 && (
                    <span className="ms-bar" aria-hidden="true">
                      <i style={{ width: `${Math.round((m.have / m.need) * 100)}%` }} />
                    </span>
                  )}
                </span>
                {m.earned ? (
                  <span className="ms-done">
                    <small>Logrado</small>
                    {m.times.length > 1 ? <strong>×{m.times.length}</strong> : m.term && <strong>{m.term}</strong>}
                  </span>
                ) : (
                  m.need > 1 && (
                    <span className="ms-count">
                      {m.have}/{m.need}
                    </span>
                  )
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </SealModal>
  )
}
