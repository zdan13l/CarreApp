import { ArrowRight, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AssignedPerson } from '../lib/assignedPeople'
import Avatar from './Avatar'

/**
 * Who Inductores has put in this group or base: the people of the passport (nickname in bold, the @ under it), read only, with the way to Inductores
 * where they are chosen. The accounts that sign in on the phones (Usuarios) are a different list, shown next to it.
 */
export default function AssignedPeople({ people, what }: { people: AssignedPerson[]; what: 'grupo' | 'base' }) {
  return (
    <div className="assigned-people">
      {people.length === 0 ? (
        <p className="assigned-empty"><UserRound size={15} aria-hidden="true" /> Nadie de Inductores en {what === 'base' ? 'esta base' : 'este grupo'} todavía.</p>
      ) : (
        <ul className="assigned-list">
          {people.map((p) => (
            <li key={p.id} className="person-line">
              <Avatar name={p.alias} photoPath={p.photo_path} size={34} />
              <span className="person-line-text"><strong>{p.alias}</strong><small className="muted">@{p.username}</small></span>
            </li>
          ))}
        </ul>
      )}
      <Link className="fix-link" to="../inductores">{people.length === 0 ? 'Elegirlo en Inductores' : 'Cambiar en Inductores'} <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  )
}
