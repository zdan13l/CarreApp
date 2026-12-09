import { CircleAlert, CircleCheck, Crown, Network } from 'lucide-react'
import InfoBox from '../../components/InfoBox'
import PageTitle from './PageTitle'
import { useCallback, useEffect, useState } from 'react'
import CommitteeLogo from '../../components/CommitteeLogo'
import EventSealView from '../../components/EventSealView'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeesOfRecord, type Committee } from '../../lib/committees'
import { loadEventSeals, type EventSeal } from '../../lib/eventSeals'
import { supabase } from '../../lib/supabase'
import { errMsg, useAdmin } from './AdminContext'

export interface Rec {
  id: string
  role: string
  committee: string | null
  committee_lead: boolean
  extra_committees: string[]
  extra_leads: string[]
  passports: { full_name: string; username: string } | null
}
export interface Person { id: string; full_name: string; username: string }

// The coordi and the committees of THIS carrera. The committees themselves are global (Administración global → Comités); what is particular of an
// edition is which ones take part, who coordinates each one and who the coordi of the carrera is. Nothing is inherited from the previous carrera.
export default function CarreraComites() {
  useCatalogVersion()
  const { event, reload } = useAdmin()
  const [records, setRecords] = useState<Rec[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [assigned, setAssigned] = useState<Set<string>>(new Set())
  const [seals, setSeals] = useState<EventSeal[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)

  const eventId = event?.id
  const termId = event?.term_id
  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const ec = await supabase.from('event_committees').select('committee_key').eq('event_id', eventId)
    if (ec.error) return setMissing(true)
    setAssigned(new Set((ec.data ?? []).map((x) => x.committee_key as string)))
    const [pp, rec] = await Promise.all([
      supabase.from('passports').select('id, full_name, username').order('full_name'),
      termId
        ? supabase.from('passport_records').select('id, role, committee, committee_lead, extra_committees, extra_leads, passports(full_name, username)').eq('term_id', termId)
        : Promise.resolve({ data: [] }),
    ])
    setPeople((pp.data ?? []) as Person[])
    setRecords((rec.data ?? []) as unknown as Rec[])
    setSeals(await loadEventSeals(eventId))
    await loadCatalog()
  }, [eventId, termId])
  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
      await reload()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  if (!event) return null
  if (missing) return <p className="warn">Falta aplicar la migración 0037 (comités y coordi por carrera).</p>
  const locked = event.phase === 'archived'
  const goldSeal = seals.find((s) => s.kind === 'coordinator')
  const coordisOf = (key: string) => coordisIn(records, key)

  function setCarreraCoordi(personId: string) {
    if (!supabase || !eventId) return
    void run(async () => {
      const { error: err } = await supabase!.from('events').update({ coordinator_id: personId || null }).eq('id', eventId)
      if (err) throw new Error('No se pudo cambiar el coordi de la carrera.')
      // in this carrera's semester they are the coordi (if they take part in it)
      if (personId && termId) await supabase!.from('passport_records').update({ role: 'coordinator', team_id: null, base_id: null }).eq('passport_id', personId).eq('term_id', termId)
    })
  }

  function toggle(key: string, on: boolean) {
    if (!supabase || !eventId) return
    void run(async () => {
      const { error: err } = on
        ? await supabase!.from('event_committees').insert({ event_id: eventId, committee_key: key })
        : await supabase!.from('event_committees').delete().eq('event_id', eventId).eq('committee_key', key)
      if (err) throw new Error('No se pudo cambiar el comité de esta carrera.')
    })
  }

  // the new coordi of a committee takes the golden stamp; the old ones give it up (only in THIS carrera's semester)
  function setCoordi(key: string, recordId: string) {
    const next = records.find((r) => r.id === recordId)
    if (!supabase || !next) return
    void run(async () => {
      for (const old of coordisOf(key)) {
        if (old.id === next.id) continue
        const patch = old.committee === key ? { committee_lead: false } : { extra_leads: old.extra_leads.filter((k) => k !== key) }
        const { error: err } = await supabase!.from('passport_records').update(patch).eq('id', old.id)
        if (err) throw new Error('No se pudo quitar al coordi anterior.')
      }
      let patch: Record<string, unknown>
      if (next.committee === key) patch = { committee_lead: true }
      else if (next.extra_committees.includes(key)) patch = { extra_leads: [...new Set([...next.extra_leads, key])] }
      else if (!next.committee) patch = { committee: key, committee_lead: true }
      else patch = { extra_committees: [...next.extra_committees, key], extra_leads: [...next.extra_leads, key] }
      const { error: err } = await supabase!.from('passport_records').update(patch).eq('id', next.id)
      if (err) throw new Error('No se pudo poner al coordi nuevo.')
    })
  }

  const committees = allCommittees().filter((c) => c.active !== false || assigned.has(c.key))
  return (
    <CarreraComitesView
      eventName={event.name}
      coordinatorId={event.coordinator_id ?? null}
      people={people}
      records={records}
      committees={committees}
      assigned={assigned}
      goldSeal={goldSeal}
      busy={busy}
      locked={locked}
      error={error}
      onCarreraCoordi={setCarreraCoordi}
      onToggle={toggle}
      onCoordi={setCoordi}
    />
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const coordisIn = (records: Rec[], key: string) => records.filter((r) => committeesOfRecord(r).some((c) => c.key === key && c.lead))
const membersIn = (records: Rec[], key: string) => records.filter((r) => committeesOfRecord(r).some((c) => c.key === key))

/** What is worth fixing in the coordi and committees of a carrera (none of it blocks enabling it). */
export function committeeIssues(coordinatorId: string | null, committees: Committee[], assigned: Set<string>, records: Rec[]): string[] {
  const out: string[] = []
  if (!coordinatorId) out.push('La carrera no tiene coordi: elígelo para que reciba el sello dorado.')
  if (records.length === 0) out.push('Ningún inductor participa todavía en esta carrera: súmalos en el paso 7 para elegir los coordis de los comités.')
  const on = committees.filter((c) => assigned.has(c.key))
  if (assigned.size === 0) out.push('Ningún comité participa todavía: activa los que tiene esta carrera.')
  const noLead = on.filter((c) => coordisIn(records, c.key).length === 0)
  if (records.length > 0 && noLead.length) out.push(`${plural(noLead.length, 'comité', 'comités')} sin coordi: ${noLead.map((c) => c.name).join(', ')}.`)
  return out
}

// The coordi and the committees of a carrera, drawn from its data: the summary on top (counts and what is missing), then one grid with the
// coordi of the carrera first (the golden card) and a card per committee (its logo, whether it takes part, its coordis and its people).
export function CarreraComitesView({ eventName, coordinatorId, people, records, committees, assigned, goldSeal, busy, locked, error, onCarreraCoordi, onToggle, onCoordi }: {
  eventName: string
  coordinatorId: string | null
  people: Person[]
  records: Rec[]
  committees: Committee[]
  assigned: Set<string>
  goldSeal?: EventSeal
  busy: boolean
  locked: boolean
  error: string | null
  onCarreraCoordi: (personId: string) => void
  onToggle: (key: string, on: boolean) => void
  onCoordi: (key: string, recordId: string) => void
}) {
  const coordinator = people.find((p) => p.id === coordinatorId)
  const on = committees.filter((c) => assigned.has(c.key))
  const led = on.filter((c) => coordisIn(records, c.key).length > 0).length
  const inCommittees = records.filter((r) => committeesOfRecord(r).some((c) => assigned.has(c.key))).length
  const issues = committeeIssues(coordinatorId, committees, assigned, records)
  const sorted = [...records].sort((a, b) => (a.passports?.full_name ?? '').localeCompare(b.passports?.full_name ?? '', 'es'))
  return (
    <>
      <PageTitle step={6}>Coordi y comités</PageTitle>
      <InfoBox icon={<Network size={24} aria-hidden="true" />} title="¿Quién coordina y qué hacen los comités en una carrera?">
        <p>El coordi de la carrera es quien la dirige: recibe el sello dorado y es quien aparece como coordi en el pasaporte de esa edición.</p>
        <p>Los comités son los equipos de inductores (Clausura, Meraki, Carrera…). Aquí eliges cuáles participan en esta carrera y quién coordina cada uno; quien coordina un comité lleva su logo dorado.</p>
        <p>El coordi y los comités cambian de una carrera a otra y no se heredan.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${issues.length ? 'soft' : 'full'}`} aria-label="El coordi y los comités de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Coordi y comités de {eventName}</span>
          <strong className="step-hero-title">{on.length === 0 ? 'Ningún comité participa' : `${plural(on.length, 'comité participa', 'comités participan')}`}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Comités con coordi</dt><dd>{led}<small>/{on.length}</small></dd></div>
          <div><dt>Inductores en comités</dt><dd>{inCommittees}<small>/{records.length}</small></dd></div>
          <div><dt>Coordi de la carrera</dt><dd>{coordinator ? 1 : 0}<small>/1</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {issues.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: la carrera tiene coordi y cada comité que participa tiene el suyo.</p>
          ) : (
            <ul className="step-issues">{issues.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}</ul>
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="cm-grid">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Network size={20} /></span>
          <h2 id="cm-grid">El coordi y los comités</h2>
          <span className="badge">{assigned.size} de {committees.length}</span>
        </header>
        <ul className="committee-grid carrera-committees">
          <li>
            <section className={`card committee-card event-coordi${coordinator ? '' : ' empty'}`}>
              <header className="committee-head">
                <span className="committee-seal-slot"><EventSealView shape={goldSeal?.shape ?? 'circle'} color={goldSeal?.color ?? 'currentColor'} gold size={64} initial={coordinator?.full_name} label="Sello dorado del coordi" /></span>
                <div className="committee-title grow">
                  <span className="committee-kicker"><Crown size={14} aria-hidden="true" /> Coordi de la carrera</span>
                  <h2>{coordinator ? coordinator.full_name : 'Sin coordi todavía'}</h2>
                  <small className="muted">{coordinator ? `@${coordinator.username} · recibe el sello dorado` : 'Elige uno para que reciba el sello dorado'}</small>
                </div>
              </header>
              <select value={coordinatorId ?? ''} disabled={busy || locked} onChange={(e) => onCarreraCoordi(e.target.value)} aria-label="Coordi de la carrera">
                <option value="">Sin coordi</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.full_name} (@{p.username})</option>)}
              </select>
            </section>
          </li>
          {[...on, ...committees.filter((c) => !assigned.has(c.key))].map((c) => { // the ones that take part first
            const isOn = assigned.has(c.key)
            const coordis = coordisIn(records, c.key)
            const members = membersIn(records, c.key)
            return (
              <li key={c.key}>
                <section className={`card committee-card${isOn ? (coordis.length ? '' : ' short') : ' off'}`} style={{ ['--accent' as string]: committeeColour(c.key, c.ink, c.color) }}>
                  <header className="committee-head">
                    <span className="committee-seal-slot"><CommitteeLogo committee={c.key} gold={isOn && coordis.length > 0} size={64} label={`Logo del comité ${c.name}`} /></span>
                    <div className="committee-title grow">
                      <h2>{c.name}</h2>
                      <label className="switch-row">
                        <input type="checkbox" checked={isOn} disabled={busy || locked} onChange={(e) => onToggle(c.key, e.target.checked)} />
                        <span>Participa en esta carrera</span>
                      </label>
                    </div>
                  </header>
                  {isOn ? (
                    <div className="committee-coordi">
                      {coordis.length === 0 ? (
                        <p className="committee-missing"><CircleAlert size={15} aria-hidden="true" /> Sin coordi en esta carrera</p>
                      ) : (
                        <p className="committee-leads"><Crown size={15} aria-hidden="true" /> {coordis.map((r) => <span key={r.id} className="chip">{r.passports?.full_name}</span>)}</p>
                      )}
                      <small className="muted">{members.length === 0 ? 'Nadie de esta carrera está en el comité todavía' : plural(members.length, 'persona en el comité', 'personas en el comité')}</small>
                      <select value="" disabled={busy || locked || records.length === 0} onChange={(e) => e.target.value && onCoordi(c.key, e.target.value)} aria-label={`Coordi de ${c.name}`}>
                        <option value="">{records.length === 0 ? 'Primero agrega inductores a esta carrera' : coordis.length ? 'Cambiar coordi…' : 'Elegir coordi…'}</option>
                        {sorted.filter((r) => !coordis.some((x) => x.id === r.id)).map((r) => <option key={r.id} value={r.id}>{r.passports?.full_name} (@{r.passports?.username})</option>)}
                      </select>
                    </div>
                  ) : (
                    <p className="muted">No participa: actívalo para elegirle coordi.</p>
                  )}
                </section>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
