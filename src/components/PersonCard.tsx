import { useState, type ReactNode } from 'react'
import { isImageReady, useImagesReady } from '../lib/imageReady'
import { type PassportPersonRow } from '../lib/passports'
import { photoUrl } from '../lib/storage'

// One person of the passport opened big (inside the window, whose head already says their name): their profile photo and what they study.
// The small copy, already on the phone from the list, stands in until the big photo has arrived whole.
export default function PersonCard({ person, blank }: { person: PassportPersonRow; blank?: ReactNode }) {
  const big = photoUrl(person.photo_path, false) // the big one: it is shown large
  const small = photoUrl(person.photo_path, true)
  const [noSmall, setNoSmall] = useState(false) // photos older than the small copy
  useImagesReady([big])
  const photo = big && (noSmall || isImageReady(big)) ? big : small
  const careers = [person.career, person.second_career].map((c) => c?.trim()).filter(Boolean)
  return (
    <figure className="person-card">
      <span className="person-photo">
        {photo ? <img src={photo} alt={`Foto de ${person.full_name}`} onError={() => setNoSmall(true)} /> : blank ?? <span aria-hidden="true">{person.full_name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'}</span>}
      </span>
      {careers.length > 0 && (
        <figcaption>
          {careers.map((c) => <span key={c} className="person-career">{c}</span>)}
        </figcaption>
      )}
    </figure>
  )
}
