import { ArrowRight, CircleCheck, Contact, Crown, Maximize2, Network, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import CommitteeLogo from '../../components/CommitteeLogo'
import SealModal from '../../components/SealModal'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeesOfRecord, type Committee } from '../../lib/committees'
import { supabase } from '../../lib/supabase'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'
import StepGaps from '../../components/StepGaps'
import { gap, type Gap } from '../../lib/gaps'

export interface Rec {
  id: string
  passport_id?: string
  role: string
  committee: string | null
  committee_lead: boolean
  extra_committees: string[]
  extra_leads: string[]
  disabled?: boolean
  passports: { full_name: string; username: string; nickname?: string | null; photo_path?: string | null } | null
}

// The committees of THIS carrera, shown at the end of Inductores (who coordinates each one, and so the carrera, is chosen there person by person).
// The people come from Inductores itself, so a change is seen here at once; only which committees take part is read here.
export function CarreraComitesSection({ records }: { records: Rec[] }) {
  useCatalogVersion()
  const { event } = useAdmin()
  const [assigned, setAssigned] = useState<Set<string>>(new Set())
  const [missing, setMissing] = useState(false)

  const eventId = event?.id
  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const ec = await supabase.from('event_committees').select('committee_key').eq('event_id', eventId)
    if (ec.error) return setMissing(true)
    setAssigned(new Set((ec.data ?? []).map((x) => x.committee_key as string)))
    await loadCatalog()
  }, [eventId])
  useEffect(() => {
    void load()
  }, [load])

  if (!event) return null
  if (missing) return <p className="warn">Falta aplicar la migración 0037 (comités y coordi por carrera).</p>
  return <CarreraComitesView embedded eventName={event.name} records={records} committees={allCommittees().filter((c) => c.active !== false || assigned.has(c.key))} assigned={assigned} />
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const nameOf = (r: Rec) => r.passports?.full_name ?? 'Sin nombre'
/** How a person is shown here: by their nickname (the full name only when they have none). */
const aliasOf = (r: Rec) => r.passports?.nickname?.trim() || nameOf(r)
const byName = (a: Rec, b: Rec) => aliasOf(a).localeCompare(aliasOf(b), 'es')
const coordisIn = (records: Rec[], key: string) => records.filter((r) => committeesOfRecord(r).some((c) => c.key === key && c.lead)).sort(byName)
const membersIn = (records: Rec[], key: string) => records.filter((r) => committeesOfRecord(r).some((c) => c.key === key)).sort(byName)

/** The committees that are shown: the ones of this carrera (and any other that already has people in it). */
export function shownCommittees(committees: Committee[], assigned: Set<string>, records: Rec[]): Committee[] {
  return committees.filter((c) => assigned.has(c.key) || membersIn(records, c.key).length > 0)
}

/** The people who are in no committee of the ones shown (every inductor should belong to at least one). */
export function withoutCommittee(shown: Committee[], records: Rec[]): Rec[] {
  return records.filter((r) => !committeesOfRecord(r).some((c) => shown.some((s) => s.key === c.key)))
}

/** What is worth fixing in the coordis and committees of a carrera (none of it blocks enabling it): committees with nobody coordinating them and inductors in no committee. */
export function committeeIssues(shown: Committee[], records: Rec[], withPeople = true): Gap[] {
  const out: Gap[] = []
  if (records.length === 0) return withPeople ? [{ label: 'Ningún inductor participa todavía en esta carrera' }] : []
  const noLead = shown.filter((c) => coordisIn(records, c.key).length === 0)
  if (noLead.length) out.push(gap(noLead.length, 'comité sin coordi', 'comités sin coordi', { names: noLead.map((c) => c.name) }))
  const loose = withPeople ? withoutCommittee(shown, records).length : 0 // inside Inductores the people without a committee are already said on top
  if (loose) out.push(gap(loose, 'inductor por asignar a un comité', 'inductores por asignar a un comité'))
  return out
}

// The coordis and the committees of a carrera, drawn from its data: the summary on top (counts and what is missing) and a card per committee
// (its logo, which opens big, its coordis and how many people it has). The coordi of the carrera is just the one of the committee Carrera.
export function CarreraComitesView({ eventName, records, committees, assigned, embedded = false }: {
  embedded?: boolean // at the end of Inductores: no title of its own, no link back to Inductores
  eventName: string
  records: Rec[]
  committees: Committee[]
  assigned: Set<string>
}) {
  const shown = shownCommittees(committees, assigned, records)
  const led = shown.filter((c) => coordisIn(records, c.key).length > 0).length
  const inCommittees = records.length - withoutCommittee(shown, records).length
  const issues = committeeIssues(shown, records, !embedded)
  return (
    <>
      {embedded ? (
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Network size={20} /></span>
          <h2 id="cm-title">Coordis y comités</h2>
        </header>
      ) : (
        <PageTitle>Coordis y comités</PageTitle>
      )}

      <section className={`card step-hero ${issues.length ? 'soft' : 'full'}`} aria-label="Los coordis y los comités de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Coordis y comités de {eventName}</span>
          <strong className="step-hero-title">{shown.length === 0 ? 'Ningún comité participa' : plural(shown.length, 'comité participa', 'comités participan')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Comités con coordi</dt><dd>{led}<small>/{shown.length}</small></dd></div>
          <div><dt>Inductores en comités</dt><dd>{inCommittees}<small>/{records.length}</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {issues.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: cada comité tiene al menos un coordi y todos los inductores están asignados al menos a un comité.</p>
          ) : (
            <>
              <StepGaps gaps={issues} />
              {!embedded && <Link className="fix-link" to="../inductores">Arreglarlo en Inductores <ArrowRight size={16} aria-hidden="true" /></Link>}
            </>
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="cm-grid">
        {!embedded && (
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Network size={20} /></span>
            <h2 id="cm-grid">Comités</h2>
            <span className="badge">{shown.length}</span>
          </header>
        )}
        {shown.length === 0 ? (
          <p className="muted">Esta carrera todavía no tiene comités.</p>
        ) : (
          <ul className="committee-grid carrera-committees">
            {shown.map((c) => <CommitteeCard key={c.key} committee={c} coordis={coordisIn(records, c.key)} members={membersIn(records, c.key)} />)}
          </ul>
        )}
      </section>

      {!embedded && <aside className="card seal-more">
        <span className="seal-more-icon" aria-hidden="true"><Contact size={22} /></span>
        <div className="seal-more-text">
          <strong>¿Algún coordi está mal o alguien no está en su comité?</strong>
          <small>En la pantalla de Inductores decides quién coordina cada comité y en qué comité va cada persona, corrígelo allá y vuelve a revisar aquí.</small>
        </div>
        <div className="seal-more-links">
          <Link to="../inductores" className="btn-like">Ir a Inductores <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </aside>}
    </>
  )
}

function PersonLine({ r, size = 36 }: { r: Rec; size?: number }) {
  return (
    <li className="person-line">
      <Avatar name={aliasOf(r)} photoPath={r.passports?.photo_path} size={size} />
      <span className="person-line-text">
        <strong>{aliasOf(r)}</strong>
        <small className="muted">@{r.passports?.username}</small>
      </span>
    </li>
  )
}

const STACK = 5 // faces shown at the foot of a card before «+N»

// One committee: its logo (tap it to see it big, with what the committee is and its people), who coordinates it and how many people it has.
function CommitteeCard({ committee: c, coordis, members }: { committee: Committee; coordis: Rec[]; members: Rec[] }) {
  const [big, setBig] = useState(false)
  const accent = committeeColour(c.key, c.ink, c.color)
  const gold = coordis.length > 0
  const others = members.filter((r) => !coordis.some((x) => x.id === r.id)) // the coordis are already shown above
  return (
    <li>
      <article className={`card committee-card${gold ? '' : ' short'}`} style={{ ['--accent' as string]: accent }}>
        <header className="committee-head">
          <button type="button" className="committee-logo-btn" aria-haspopup="dialog" aria-label={`Ver en grande el logo del comité ${c.name}`} title="Ver en grande" onClick={() => setBig(true)}>
            <CommitteeLogo committee={c.key} gold={gold} size={72} label={`Logo del comité ${c.name}`} />
            <span className="seal-card-zoom-hint" aria-hidden="true"><Maximize2 size={14} /></span>
          </button>
          <div className="committee-title grow">
            <h3>{c.name}</h3>
            {c.phrase && <small className="muted">{c.phrase}</small>}
          </div>
        </header>
        <div className="committee-coordi">
          {gold ? (
            <>
              <span className="committee-kicker"><Crown size={14} aria-hidden="true" /> {coordis.length === 1 ? 'Coordina' : 'Coordinan'}</span>
              <ul className="person-list">{coordis.map((r) => <PersonLine key={r.id} r={r} />)}</ul>
            </>
          ) : (
            <p className="committee-missing"><span className="crown-slot" aria-hidden="true"><Crown size={16} /></span> Sin coordi en esta carrera</p>
          )}
        </div>
        <p className="committee-count">
          {members.length === 0 ? <Users size={15} aria-hidden="true" /> : (
            <span className="avatar-stack" aria-hidden="true">
              {members.slice(0, STACK).map((r) => <Avatar key={r.id} name={aliasOf(r)} photoPath={r.passports?.photo_path} size={28} />)}
              {members.length > STACK && <b>+{members.length - STACK}</b>}
            </span>
          )}
          {members.length === 0 ? 'Nadie en el comité todavía' : plural(members.length, 'persona en el comité', 'personas en el comité')}
        </p>
        {big && (
          <SealModal eyebrow="Comité" title={c.name} subtitle={c.phrase || undefined} accent={accent} compact closeLabel="Cerrar" onClose={() => setBig(false)}>
            <div className="seal-zoom">
              <div className="seal-zoom-art"><CommitteeLogo committee={c.key} gold={gold} size={220} label={`Logo del comité ${c.name}`} /></div>
            </div>
            <div className="committee-zoom-info">
              {c.description && <p>{c.description}</p>}
              <h4>{coordis.length === 1 ? 'Coordina' : 'Coordinan'}</h4>
              {gold ? <ul className="person-list">{coordis.map((r) => <PersonLine key={r.id} r={r} />)}</ul> : <p className="muted">Nadie lo coordina todavía.</p>}
              <h4>{others.length === 0 ? 'Integrantes' : plural(others.length, 'integrante', 'integrantes')}</h4>
              {others.length === 0 ? <p className="muted">Nadie más de esta carrera está en el comité todavía.</p> : (
                <ul className="zoom-people">{others.map((r) => <li key={r.id} title={`@${r.passports?.username}`}>{aliasOf(r)}</li>)}</ul>
              )}
            </div>
          </SealModal>
        )}
      </article>
    </li>
  )
}
