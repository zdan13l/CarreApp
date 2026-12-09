import { CircleAlert, CircleCheck, Crown, Maximize2, Network, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import CommitteeLogo from '../../components/CommitteeLogo'
import EventSealView from '../../components/EventSealView'
import SealModal from '../../components/SealModal'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeesOfRecord, type Committee } from '../../lib/committees'
import { loadEventSeals, type EventSeal } from '../../lib/eventSeals'
import { supabase } from '../../lib/supabase'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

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

// The coordis and the committees of THIS carrera, only to look at: who coordinates each committee (and so the carrera, which is whoever coordinates the
// committee Carrera) is chosen in the Inductores of the carrera, person by person, and this screen shows the result.
export default function CarreraComites() {
  useCatalogVersion()
  const { event } = useAdmin()
  const [records, setRecords] = useState<Rec[]>([])
  const [assigned, setAssigned] = useState<Set<string>>(new Set())
  const [seals, setSeals] = useState<EventSeal[]>([])
  const [missing, setMissing] = useState(false)

  const eventId = event?.id
  const termId = event?.term_id
  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const ec = await supabase.from('event_committees').select('committee_key').eq('event_id', eventId)
    if (ec.error) return setMissing(true)
    setAssigned(new Set((ec.data ?? []).map((x) => x.committee_key as string)))
    const rec = termId
      ? await supabase.from('passport_records').select('id, passport_id, role, committee, committee_lead, extra_committees, extra_leads, disabled, passports(full_name, username, nickname, photo_path)').eq('term_id', termId).eq('disabled', false)
      : { data: [] }
    setRecords((rec.data ?? []) as unknown as Rec[])
    setSeals(await loadEventSeals(eventId))
    await loadCatalog()
  }, [eventId, termId])
  useEffect(() => {
    void load()
  }, [load])

  if (!event) return null
  if (missing) return <p className="warn">Falta aplicar la migración 0037 (comités y coordi por carrera).</p>
  return (
    <CarreraComitesView
      eventName={event.name}
      coordinatorId={event.coordinator_id ?? null}
      records={records}
      committees={allCommittees().filter((c) => c.active !== false || assigned.has(c.key))}
      assigned={assigned}
      goldSeal={seals.find((s) => s.kind === 'coordinator')}
    />
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const nameOf = (r: Rec) => r.passports?.full_name ?? 'Sin nombre'
const byName = (a: Rec, b: Rec) => nameOf(a).localeCompare(nameOf(b), 'es')
const coordisIn = (records: Rec[], key: string) => records.filter((r) => committeesOfRecord(r).some((c) => c.key === key && c.lead)).sort(byName)
const membersIn = (records: Rec[], key: string) => records.filter((r) => committeesOfRecord(r).some((c) => c.key === key)).sort(byName)

/** The committees that are shown: the ones of this carrera (and any other that already has people in it). */
export function shownCommittees(committees: Committee[], assigned: Set<string>, records: Rec[]): Committee[] {
  return committees.filter((c) => assigned.has(c.key) || membersIn(records, c.key).length > 0)
}

/** The coordi of the carrera: whoever coordinates the committee Carrera (the column of the carrera only helps while the database has not caught up). */
export function carreraCoordi(records: Rec[], coordinatorId: string | null): Rec | undefined {
  return coordisIn(records, 'carrera')[0] ?? records.find((r) => coordinatorId && r.passport_id === coordinatorId)
}

/** What is worth fixing in the coordis and committees of a carrera (none of it blocks enabling it). */
export function committeeIssues(hasCoordi: boolean, shown: Committee[], records: Rec[]): string[] {
  const out: string[] = []
  if (records.length === 0) out.push('Ningún inductor participa todavía en esta carrera: súmalos en Inductores (paso 6).')
  else {
    if (!hasCoordi) out.push('El comité Carrera no tiene coordi, así que la carrera tampoco: márcalo en Inductores (paso 6).')
    const noLead = shown.filter((c) => c.key !== 'carrera' && coordisIn(records, c.key).length === 0)
    if (noLead.length) out.push(`${plural(noLead.length, 'comité', 'comités')} sin coordi: ${noLead.map((c) => c.name).join(', ')}.`)
  }
  return out
}

// The coordis and the committees of a carrera, drawn from its data: the summary on top (counts and what is missing), the coordi of the carrera
// (the golden card) and a card per committee (its logo, which opens big, its coordis and how many people it has).
export function CarreraComitesView({ eventName, coordinatorId, records, committees, assigned, goldSeal }: {
  eventName: string
  coordinatorId: string | null
  records: Rec[]
  committees: Committee[]
  assigned: Set<string>
  goldSeal?: EventSeal
}) {
  const coordi = carreraCoordi(records, coordinatorId)
  const shown = shownCommittees(committees, assigned, records)
  const led = shown.filter((c) => coordisIn(records, c.key).length > 0).length
  const inCommittees = records.filter((r) => committeesOfRecord(r).some((c) => shown.some((s) => s.key === c.key))).length
  const issues = committeeIssues(Boolean(coordi), shown, records)
  return (
    <>
      <PageTitle step={7}>Coordis y comités</PageTitle>

      <section className={`card step-hero ${issues.length ? 'soft' : 'full'}`} aria-label="Los coordis y los comités de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Coordis y comités de {eventName}</span>
          <strong className="step-hero-title">{shown.length === 0 ? 'Ningún comité participa' : plural(shown.length, 'comité participa', 'comités participan')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Comités con coordi</dt><dd>{led}<small>/{shown.length}</small></dd></div>
          <div><dt>Inductores en comités</dt><dd>{inCommittees}<small>/{records.length}</small></dd></div>
          <div><dt>Coordi de la carrera</dt><dd>{coordi ? 1 : 0}<small>/1</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {issues.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: la carrera tiene coordi y cada comité tiene el suyo.</p>
          ) : (
            <ul className="step-issues">{issues.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}</ul>
          )}
        </div>
      </section>

      <section className="config-section coordis-section" aria-labelledby="cm-coordi">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Crown size={20} /></span>
          <h2 id="cm-coordi">Coordi de la carrera</h2>
        </header>
        <article className={`card coordi-card${coordi ? '' : ' empty'}`}>
          <span className="coordi-seal"><EventSealView shape={goldSeal?.shape ?? 'circle'} color={goldSeal?.color ?? 'currentColor'} gold size={72} initial={coordi ? nameOf(coordi) : undefined} label="Sello dorado del coordi" /></span>
          <div className="coordi-info">
            <h3>{coordi ? nameOf(coordi) : 'Sin coordi todavía'}</h3>
            {coordi?.passports && <small className="muted">{coordi.passports.nickname ? `«${coordi.passports.nickname}» · ` : ''}<span className="mono">@{coordi.passports.username}</span></small>}
            <p>{coordi ? 'Coordina el comité Carrera: por eso dirige la carrera y recibe el sello dorado.' : 'La carrera la dirige quien coordina el comité Carrera.'}</p>
          </div>
          <Link className="btn-like ghost coordi-link" to="../inductores">{coordi ? 'Cambiar en Inductores' : 'Elegirlo en Inductores'}</Link>
        </article>
      </section>

      <section className="config-section" aria-labelledby="cm-grid">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Network size={20} /></span>
          <h2 id="cm-grid">Comités</h2>
          <span className="badge">{shown.length}</span>
        </header>
        {shown.length === 0 ? (
          <p className="muted">Esta carrera todavía no tiene comités.</p>
        ) : (
          <ul className="committee-grid carrera-committees">
            {shown.map((c) => <CommitteeCard key={c.key} committee={c} coordis={coordisIn(records, c.key)} members={membersIn(records, c.key)} />)}
          </ul>
        )}
      </section>
    </>
  )
}

function PersonLine({ r, size = 36 }: { r: Rec; size?: number }) {
  return (
    <li className="person-line">
      <Avatar name={nameOf(r)} photoPath={r.passports?.photo_path} size={size} />
      <span className="person-line-text">
        <strong>{nameOf(r)}</strong>
        <small className="muted">{r.passports?.nickname ? `«${r.passports.nickname}» · ` : ''}@{r.passports?.username}</small>
      </span>
    </li>
  )
}

// One committee: its logo (tap it to see it big, with what the committee is and its people), who coordinates it and how many people it has.
function CommitteeCard({ committee: c, coordis, members }: { committee: Committee; coordis: Rec[]; members: Rec[] }) {
  const [big, setBig] = useState(false)
  const accent = committeeColour(c.key, c.ink, c.color)
  const gold = coordis.length > 0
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
            {c.tagline && <small className="muted">{c.tagline}</small>}
          </div>
        </header>
        <div className="committee-coordi">
          {gold ? (
            <>
              <span className="committee-kicker"><Crown size={14} aria-hidden="true" /> {coordis.length === 1 ? 'Coordina' : 'Coordinan'}</span>
              <ul className="person-list">{coordis.map((r) => <PersonLine key={r.id} r={r} />)}</ul>
            </>
          ) : (
            <p className="committee-missing"><CircleAlert size={15} aria-hidden="true" /> Sin coordi en esta carrera</p>
          )}
        </div>
        <p className="committee-count"><Users size={15} aria-hidden="true" /> {members.length === 0 ? 'Nadie en el comité todavía' : plural(members.length, 'persona en el comité', 'personas en el comité')}</p>
        {big && (
          <SealModal eyebrow="Comité" title={c.name} subtitle={c.tagline || undefined} accent={accent} compact closeLabel="Cerrar" onClose={() => setBig(false)}>
            <div className="seal-zoom">
              <div className="seal-zoom-art"><CommitteeLogo committee={c.key} gold={gold} size={220} label={`Logo del comité ${c.name}`} /></div>
            </div>
            <div className="committee-zoom-info">
              {c.phrase && <p className="committee-zoom-phrase">«{c.phrase}»</p>}
              {c.description && <p>{c.description}</p>}
              <h4>{coordis.length === 1 ? 'Coordina' : 'Coordinan'}</h4>
              {gold ? <ul className="person-list">{coordis.map((r) => <PersonLine key={r.id} r={r} />)}</ul> : <p className="muted">Nadie lo coordina todavía.</p>}
              <h4>{plural(members.length, 'persona', 'personas')} en esta carrera</h4>
              {members.length === 0 ? <p className="muted">Nadie de esta carrera está en el comité todavía.</p> : (
                <ul className="zoom-people">{members.map((r) => <li key={r.id} className={coordis.some((x) => x.id === r.id) ? 'lead' : ''}>{nameOf(r)}</li>)}</ul>
              )}
            </div>
          </SealModal>
        )}
      </article>
    </li>
  )
}
