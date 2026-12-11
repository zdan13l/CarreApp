import type { ReactNode } from 'react'

/** One block of the «Equipo» tab of a group or a base: who it is about, one line of what they do, and their cards. */
export default function Crew({ icon, title, note, count, children }: { icon: ReactNode; title: string; note: string; count: number; children: ReactNode }) {
  return (
    <section className="crew">
      <header className="crew-head">
        <span className="crew-icon" aria-hidden="true">{icon}</span>
        <div className="crew-title">
          <h4>{title}</h4>
          <small>{note}</small>
        </div>
        <span className={`crew-count${count ? '' : ' none'}`}>{count}</span>
      </header>
      {children}
    </section>
  )
}
