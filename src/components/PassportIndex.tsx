import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { IndexSection } from '../lib/passportIndex'

// The index of the passport: a sheet over the page with every chapter and its pages; tapping one turns to it.
export default function PassportIndex({ sections, page, onGo, onClose }: { sections: IndexSection[]; page: number; onGo: (page: number) => void; onClose: () => void }) {
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="pp-index" role="dialog" aria-modal="true" aria-label="Índice del pasaporte">
      <header className="pp-index-head">
        <div>
          <p className="pp-index-kicker mono">Pasaporte</p>
          <h2>Índice</h2>
        </div>
        <button type="button" className="pp-icon-btn ghost" onClick={onClose} aria-label="Cerrar el índice">
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      <div className="pp-index-body">
        {sections.map((section, n) => (
          <section key={section.key} className="pp-chapter">
            <h3>
              <span className="pp-chapter-no mono">{String(n + 1).padStart(2, '0')}</span>
              <span>
                {section.title}
                {section.subtitle && <small>{section.subtitle}</small>}
              </span>
            </h3>
            <ol>
              {section.entries.map((e) => (
                <li key={e.page}>
                  <button type="button" ref={e.page === page ? current : undefined} className={e.page === page ? 'ghost on' : 'ghost'} aria-current={e.page === page ? 'page' : undefined} onClick={() => onGo(e.page)}>
                    <span className="pp-entry-label">{e.label}</span>
                    <i aria-hidden="true" />
                    <span className="pp-entry-page mono">{e.page + 1}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
