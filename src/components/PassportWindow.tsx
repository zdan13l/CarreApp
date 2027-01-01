import type { CSSProperties, ReactNode } from 'react'
import SealModal from './SealModal'

export type PassportShow = {
  eyebrow: string
  title: string
  subtitle?: string
  /** A medal hangs and swings once; a seal is stamped onto the paper; a person comes as their photo. */
  kind: 'medal' | 'seal' | 'person'
  piece: ReactNode
  /** The colour of the head band (the gold of the app when there is none). */
  accent?: string
  note?: ReactNode
  /** The words that go with the piece, on the same paper, under a golden line. */
  story?: ReactNode
}

// Whatever is tapped in the passport opens big in the same window as the seals of the coordinator: a head in the colour of the piece that says what
// it is, the X to leave, a ticket edge and the piece on paper inside a dashed frame.
export default function PassportWindow({ shown, style, onClose }: { shown: PassportShow; style?: CSSProperties; onClose: () => void }) {
  const { eyebrow, title, subtitle, kind, piece, accent, note, story } = shown
  return (
    <SealModal eyebrow={eyebrow} title={title} subtitle={subtitle} accent={accent} compact className="pp-window" backdropClassName="over-passport" closeLabel="Cerrar" onClose={onClose}>
      <div className={`pp-show ${kind}${story ? ' with-story' : ''}`} style={style}>
        <div className="pp-show-piece">{piece}</div>
        {story && <div className="pp-show-story">{story}</div>}
      </div>
      {note && <div className="pp-show-note">{note}</div>}
    </SealModal>
  )
}
