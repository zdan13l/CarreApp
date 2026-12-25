import { type PassportPersonRow } from '../lib/passports'
import { photoUrl } from '../lib/storage'

// One person of the passport opened big (inside the window, whose head already says their name): their profile photo and what they study.
export default function PersonCard({ person }: { person: PassportPersonRow }) {
  const photo = photoUrl(person.photo_path, false) // the big one: it is shown large
  const careers = [person.career, person.second_career].map((c) => c?.trim()).filter(Boolean)
  return (
    <figure className="person-card">
      <span className="person-photo">
        {photo ? <img src={photo} alt={`Foto de ${person.full_name}`} /> : <span aria-hidden="true">{person.full_name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'}</span>}
      </span>
      {careers.length > 0 && (
        <figcaption>
          {careers.map((c) => <span key={c} className="person-career">{c}</span>)}
        </figcaption>
      )}
    </figure>
  )
}
