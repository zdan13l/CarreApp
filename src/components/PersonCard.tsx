import { callName, type PassportPersonRow } from '../lib/passports'
import { photoUrl } from '../lib/storage'

// One person of the passport opened big (inside the Spotlight): their profile photo, how they are called, their name and what they study.
export default function PersonCard({ person }: { person: PassportPersonRow }) {
  const name = callName(person)
  const photo = photoUrl(person.photo_path, false) // the big one: it is shown large
  const careers = [person.career, person.second_career].map((c) => c?.trim()).filter(Boolean)
  return (
    <figure className="person-card">
      <span className="person-photo">
        {photo ? <img src={photo} alt={`Foto de ${person.full_name}`} /> : <span aria-hidden="true">{person.full_name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'}</span>}
      </span>
      <figcaption>
        <strong>{name}</strong>
        {name !== person.full_name && <span className="person-name">{person.full_name}</span>}
        {careers.map((c) => <span key={c} className="person-career">{c}</span>)}
      </figcaption>
    </figure>
  )
}
