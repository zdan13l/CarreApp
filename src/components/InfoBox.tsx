import type { ReactNode } from 'react'

/**
 * The explanation at the top of a global screen of the panel: a closed card with an icon and a question («¿Qué es un inductor?») that opens on a short
 * text in a quotation, so whoever arrives knows what the things on that screen are. `footer` is the signature line of the quotation.
 */
export default function InfoBox({ icon, title, children, footer }: { icon: ReactNode; title: string; children: ReactNode; footer?: string }) {
  return (
    <details className="card info-box">
      <summary>{icon}<span>{title}</span></summary>
      <blockquote>
        {children}
        {footer && <footer>{footer}</footer>}
      </blockquote>
    </details>
  )
}
