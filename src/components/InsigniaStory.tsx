import { CRUZ_TEXT, insigniaText } from '../lib/insigniaTexts'
import { MEDAL_SIZE } from '../lib/medalSize'
import CruzClaver from './CruzMedal'
import Insignia from './Insignia'

// The insignia of a career opened in the passport: the big medal with its ribbon and what it means (being an engineer of that career). The medal it
// comes from, the Cruz San Pedro Claver, has its own sheet and its own story below.
export default function InsigniaStory({ career, other = false }: { career: string; other?: boolean }) {
  const t = insigniaText(career, other)
  return (
    <>
      <p className="moment-kicker">{other ? 'Tu otra insignia' : 'Tu insignia'}</p>
      <div className="insignia-zoom">
        <Insignia career={career} size={MEDAL_SIZE.zoom} other={other} />
      </div>
      <h2>{career || 'Ingeniería'}</h2>
      <div className="insignia-story">
        {t.paragraphs.map((p, i) => (i === 0 ? <p key={i}><strong>{p}</strong></p> : <p key={i}>{p}</p>))}
      </div>
    </>
  )
}

/** The Cruz San Pedro Claver opened in the passport: the medal big and what it is for the Javeriana community. */
export function CruzStory() {
  return (
    <>
      <p className="moment-kicker">De dónde viene tu insignia</p>
      <div className="insignia-zoom">
        <CruzClaver size={MEDAL_SIZE.zoom} />
      </div>
      <h2>Cruz San Pedro Claver</h2>
      <div className="insignia-story">
        {CRUZ_TEXT.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </>
  )
}
