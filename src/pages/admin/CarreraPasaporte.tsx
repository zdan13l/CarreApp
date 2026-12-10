import { ArrowRight, CircleAlert, CircleCheck, Contact, Eye, Feather, GraduationCap, HeartHandshake, PenLine, Sprout, Users } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import CommitteeLogo from '../../components/CommitteeLogo'
import InfoBox from '../../components/InfoBox'
import SealModal from '../../components/SealModal'
import Signature from '../../components/Signature'
import SignatureUpload from '../../components/SignatureUpload'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeeOf, committeesOfRecord, type Committee } from '../../lib/committees'
import { confirmDialog } from '../../lib/dialog'
import {
  authorsFor, careerGroupsOf, COORDIS_FLOURISH, coordisOf, NEO_COMMITTEE, signatureOf, signerRole, uploadedSignature, wordOf, WORDS_MAX,
  type Candidate, type PassportWord, type WordKind,
} from '../../lib/passportWords'
import { supabase } from '../../lib/supabase'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

/** What the coordinator saves of one text. */
export interface Draft { kind: WordKind; committee: string | null; coordi_id: string | null; message: string; author_id: string | null; author_name: string | null; signature: string | null }

export interface CareerGroup { id: string; name: string; color?: string | null }
export interface Careers { groups: CareerGroup[]; list: { name: string; group_id: string }[] }

const NEEDS_0065 = 'Falta aplicar la migración 0065_cartas_por_coordi.sql.'

// The words the passports of THIS carrera print, each signed by whoever wrote it: the coordinator writes them here, says who the author is and
// uploads that person's signature.
export default function CarreraPasaporte() {
  useCatalogVersion()
  const { event } = useAdmin()
  const [data, setData] = useState<{ termName: string; words: PassportWord[]; people: Candidate[]; careers: Careers } | null>(null)
  const [missing, setMissing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const termId = event?.term_id
  const load = useCallback(async () => {
    if (!supabase || !termId) return
    const w = await supabase.from('passport_words').select('term_id, kind, committee, coordi_id, message, author_id, author_name, signature').eq('term_id', termId)
    if (w.error) {
      if (/coordi_id/.test(w.error.message)) return setMissing(NEEDS_0065)
      return /passport_words/.test(w.error.message) ? setMissing('Falta aplicar las migraciones 0064 y 0065.') : setError('No se pudieron cargar las palabras.')
    }
    const [t, p, g, c] = await Promise.all([
      supabase.from('terms').select('name').eq('id', termId).maybeSingle(),
      supabase.from('passport_records').select('passport_id, career, committee, committee_lead, extra_committees, extra_leads, passports(full_name, username, nickname, joined_term, second_career)').eq('term_id', termId).eq('disabled', false),
      supabase.from('career_groups').select('id, name, color').order('sort_order'),
      supabase.from('careers').select('name, group_id'),
    ])
    if (t.error || p.error || g.error || c.error) return setError('No se pudieron cargar las palabras.')
    await loadCatalog()
    setMissing(null)
    setData({
      termName: (t.data?.name as string | undefined) ?? '',
      words: (w.data ?? []) as PassportWord[],
      people: (p.data ?? []) as unknown as Candidate[],
      careers: { groups: (g.data ?? []) as CareerGroup[], list: (c.data ?? []) as Careers['list'] },
    })
  }, [termId])
  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => PromiseLike<{ error: unknown }>, failure: string): Promise<boolean> {
    setBusy(true)
    setError(null)
    const r = await action()
    if (r.error) setError(failure)
    else await load()
    setBusy(false)
    return !r.error
  }
  const save = (d: Draft) => run(() => supabase!.from('passport_words').upsert({ term_id: termId, ...d }, { onConflict: 'term_id,kind,committee,coordi_id' }), 'No se pudo guardar el texto.')
  const remove = (kind: WordKind, committee: string | null, coordi: string | null) => run(() => {
    let q = supabase!.from('passport_words').delete().eq('term_id', termId!).eq('kind', kind)
    q = committee ? q.eq('committee', committee) : q.is('committee', null)
    return coordi ? q.eq('coordi_id', coordi) : q.is('coordi_id', null)
  }, 'No se pudo borrar el texto.')

  if (!event) return null
  if (!termId) return <p className="warn">Esta carrera todavía no tiene semestre (aplica la migración 0037).</p>
  return (
    <CarreraPasaporteView
      eventName={event.name}
      termId={termId}
      termName={data?.termName ?? ''}
      words={data?.words ?? null}
      people={data?.people ?? []}
      careers={data?.careers ?? { groups: [], list: [] }}
      committees={allCommittees().filter((c) => c.active !== false)}
      missing={missing}
      busy={busy}
      error={error}
      onSave={save}
      onRemove={remove}
    />
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export interface Slot {
  kind: WordKind
  committee: string | null
  coordi: string | null // whose letter it is
  from: string
  to: string
  seen: string // who reads it in their passport
  empty: string // why nobody can be chosen as its author
}

export interface Slots {
  general: Slot[]
  neo: { committee: Committee; slots: Slot[] } | null
  others: { committee: Committee; slots: Slot[] }[]
  careers: { coordi: string; name: string; groups: CareerGroup[]; slots: Slot[] }[]
}

/**
 * The texts of an induction, in the order they are shown: the one of all the coordis; the ones of each committee (a letter from and to each of its
 * coordis; the committee of the new inductors also writes with them); and the ones of each coordi with their group of careers. A text already
 * written for somebody who no longer coordinates keeps its card, so that it can be seen and removed.
 */
export function slotsOf(committees: Committee[], people: Candidate[], careers: Careers, words: PassportWord[], termId: string, termName: string): Slots {
  const nameOf = (id: string) => people.find((p) => p.passport_id === id)?.passports?.full_name ?? 'Alguien que ya no coordina'
  const coordis = coordisOf(people)
  const written = (kinds: WordKind[], committee: string | null) => words.filter((w) => w.term_id === termId && kinds.includes(w.kind) && (w.committee ?? null) === committee)

  const of = (c: Committee): Slot[] => {
    const neo = c.key === NEO_COMMITTEE
    const kinds: WordKind[] = neo ? ['committee', 'to_lead', 'to_neos'] : ['committee', 'to_lead']
    const now = coordis.filter((p) => committeesOfRecord(p).some((m) => m.key === c.key && m.lead)).map((p) => p.passport_id)
    const old = written(kinds, c.key).map((w) => w.coordi_id ?? null).filter((id) => id === null || !now.includes(id))
    const ids: (string | null)[] = now.length || old.length ? [...now, ...new Set(old)] : [null]
    // each kind in turn, so that the letters of two coordis sit side by side
    const slots = kinds.flatMap((kind) => ids.map((id): Slot => {
      const who = id ? nameOf(id) : `Quien coordina ${c.name}`
      const nobody = `Nadie coordina ${c.name} todavía.`
      if (kind === 'committee') return { kind, committee: c.key, coordi: id, from: who, to: 'su comité', seen: `Todo ${c.name}`, empty: nobody }
      if (kind === 'to_neos') return { kind, committee: c.key, coordi: id, from: who, to: 'los neoinductores', seen: 'Solo los neoinductores', empty: nobody }
      return { kind, committee: c.key, coordi: id, from: `El comité ${c.name}`, to: id ? who : 'quien lo coordina', seen: id ? `Solo ${who}` : 'Solo quien coordina', empty: `Nadie más está en ${c.name} todavía.` }
    }))
    if (neo) slots.push({ kind: 'from_neos', committee: c.key, coordi: null, from: 'Los neoinductores', to: c.name, seen: `Todo ${c.name}`, empty: `Nadie entró a inducción en ${termName || 'este semestre'}.` })
    return slots
  }

  const receivers = [...new Set([...coordis.map((p) => p.passport_id), ...written(['to_group', 'from_group'], null).map((w) => w.coordi_id).filter((id): id is string => Boolean(id))])]
  const neo = committees.find((c) => c.key === NEO_COMMITTEE)
  return {
    general: [{ kind: 'coordis', committee: null, coordi: null, from: 'Los coordis', to: 'sus inductores', seen: 'Todos los inductores', empty: 'Ningún comité tiene coordi todavía.' }],
    neo: neo ? { committee: neo, slots: of(neo) } : null,
    others: committees.filter((c) => c.key !== NEO_COMMITTEE).map((c) => ({ committee: c, slots: of(c) })),
    careers: receivers.map((id) => {
      const person = people.find((p) => p.passport_id === id)
      const mine = person ? careerGroupsOf(person, careers.list) : []
      const groups = mine.map((g) => careers.groups.find((x) => x.id === g)).filter((g): g is CareerGroup => Boolean(g))
      const label = groups.map((g) => g.name).join(' y ') || 'su carrera'
      const name = nameOf(id)
      return {
        coordi: id,
        name,
        groups,
        slots: [
          { kind: 'to_group', committee: null, coordi: id, from: name, to: label, seen: `Los inductores de ${label}`, empty: `${name} ya no está en esta inducción.` },
          { kind: 'from_group', committee: null, coordi: id, from: label, to: name, seen: `Solo ${name}`, empty: `Nadie más es de ${label} en esta inducción.` },
        ],
      }
    }),
  }
}

export function CarreraPasaporteView({ eventName, termId, termName, words, people, careers, committees, missing = null, busy, error = null, onSave, onRemove }: {
  eventName: string
  termId: string
  termName: string
  words: PassportWord[] | null // null: still loading (or a migration is missing)
  people: Candidate[]
  careers: Careers
  committees: Committee[]
  missing?: string | null
  busy: boolean
  error?: string | null
  onSave: (draft: Draft) => Promise<boolean>
  onRemove: (kind: WordKind, committee: string | null, coordi: string | null) => Promise<boolean>
}) {
  const [editing, setEditing] = useState<{ slot: Slot; colour: string } | null>(null)
  const slots = slotsOf(committees, people, careers, words ?? [], termId, termName)
  const all = [...slots.general, ...(slots.neo?.slots ?? []), ...slots.others.flatMap((g) => g.slots), ...slots.careers.flatMap((g) => g.slots)]
  const of = (s: Slot) => wordOf(words ?? [], termId, s.kind, s.committee, s.coordi)
  const texts = all.filter((s) => of(s)).length
  const signed = all.filter((s) => { const w = of(s); return w && signatureOf(w) }).length
  const unsigned = texts - signed
  const noWelcome = !of(slots.general[0])
  const complete = !noWelcome && !unsigned && texts === all.length
  const colourOf = (key: string) => {
    const c = committeeOf(key)
    return c ? committeeColour(c.key, c.ink, c.color) : 'var(--gold)'
  }
  const names = coordisOf(people).map((p) => p.passports!.full_name).join(' · ')
  const card = (s: Slot, colour: string) => <LetterCard key={`${s.kind}-${s.committee}-${s.coordi}`} slot={s} word={of(s)} colour={colour} onOpen={() => setEditing({ slot: s, colour })} />
  const box = ({ committee: c, slots: list }: { committee: Committee; slots: Slot[] }) => (
    <div key={c.key} className="card letter-committee" style={{ ['--accent' as string]: colourOf(c.key) }}>
      <header>
        <span className="letter-committee-logo"><CommitteeLogo committee={c.key} size={40} label="" /></span>
        <h3>{c.name}</h3>
        <span className="letter-committee-count">{list.filter(of).length}/{list.length}</span>
      </header>
      <ul className="letter-grid">{list.map((s) => card(s, colourOf(c.key)))}</ul>
    </div>
  )

  return (
    <>
      <PageTitle step={8}>Pasaporte</PageTitle>
      <InfoBox icon={<Feather size={24} aria-hidden="true" />} title="¿Qué palabras lleva el pasaporte?">
        <p>Las que se escriben las personas de esta inducción: los coordis a sus inductores, cada comité con sus coordis, cada coordi con su grupo de carrera y los neoinductores con {slots.neo?.committee.name ?? 'Bienvenida'}.</p>
        <p>Cada texto sale en el pasaporte con la firma de quien lo escribió, y solo lo ve a quien va dirigido.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}
      {missing ? (
        <p className="warn">{missing}</p>
      ) : !words ? (
        <p className="loading">Cargando…</p>
      ) : (
        <>
          <section className={`card step-hero ${complete ? 'full' : 'soft'}`} aria-label="Las palabras de los pasaportes">
            <div className="step-hero-name">
              <span className="step-hero-kicker">Pasaporte de {eventName}</span>
              <strong className="step-hero-title">{texts === 0 ? 'Ningún texto todavía' : plural(texts, 'texto escrito', 'textos escritos')}</strong>
            </div>
            <dl className="step-hero-stats">
              <div><dt>Escritos</dt><dd>{texts}<small>/{all.length}</small></dd></div>
              <div><dt>Firmados</dt><dd>{signed}<small>/{all.length}</small></dd></div>
            </dl>
            <div className="step-hero-status" role="status">
              {complete ? (
                <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: todas las palabras están escritas y firmadas.</p>
              ) : (
                <ul className="step-issues">
                  {noWelcome && <li><CircleAlert size={17} aria-hidden="true" /> Faltan las palabras de los coordis para los pasaportes de esta inducción.</li>}
                  {unsigned > 0 && <li><CircleAlert size={17} aria-hidden="true" /> {plural(unsigned, 'texto escrito sin firma', 'textos escritos sin firma')}.</li>}
                  {texts < all.length && <li><CircleAlert size={17} aria-hidden="true" /> {plural(all.length - texts, 'texto por escribir', 'textos por escribir')}.</li>}
                </ul>
              )}
            </div>
          </section>

          <Section id="pw-general" icon={<Users size={20} />} title="Para todos los inductores">
            <ul className="letter-grid single">{slots.general.map((s) => card(s, 'var(--gold)'))}</ul>
          </Section>

          {slots.neo && (
            <Section id="pw-neo" icon={<Sprout size={20} />} title={`${slots.neo.committee.name} y los neoinductores`}>
              <p className="config-note muted">{slots.neo.committee.name} es quien induce a los neoinductores: además de las cartas de todo comité, tiene las que se cruza con ellos.</p>
              {box(slots.neo)}
            </Section>
          )}

          <Section id="pw-committees" icon={<HeartHandshake size={20} />} title="Los demás comités">
            <div className="letter-committees">{slots.others.map(box)}</div>
          </Section>

          <Section id="pw-careers" icon={<GraduationCap size={20} />} title="Cada coordi y su grupo de carrera">
            {slots.careers.length === 0 ? (
              <p className="config-note muted">Cuando haya coordis, aquí se escriben con su grupo de carrera.</p>
            ) : (
              <div className="letter-committees">
                {slots.careers.map((g) => {
                  const colour = g.groups[0]?.color || 'var(--gold)'
                  return (
                    <div key={g.coordi} className="card letter-committee" style={{ ['--accent' as string]: colour }}>
                      <header>
                        <span className="letter-committee-logo"><GraduationCap size={24} aria-hidden="true" /></span>
                        <h3>{g.name} <small>{g.groups.map((x) => x.name).join(' y ') || 'Sin grupo de carreras'}</small></h3>
                        <span className="letter-committee-count">{g.slots.filter(of).length}/{g.slots.length}</span>
                      </header>
                      {g.groups.length === 0 && <p className="warn">Su carrera no está en ningún grupo: revísala en Inductores o en Carreras y temáticas.</p>}
                      <ul className="letter-grid">{g.slots.map((s) => card(s, colour))}</ul>
                    </div>
                  )
                })}
              </div>
            )}
          </Section>

          <aside className="card seal-more">
            <span className="seal-more-icon" aria-hidden="true"><Contact size={22} /></span>
            <div className="seal-more-text">
              <strong>¿No aparece la persona que va a firmar?</strong>
              <small>Quién coordina, quién está en cada comité, qué estudia y en qué semestre entró se decide en Inductores. Corrígelo allá y vuelve a escribir aquí.</small>
            </div>
            <div className="seal-more-links">
              <Link to="../inductores" className="btn-like">Ir a Inductores <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </aside>
        </>
      )}

      {editing && (
        <SealModal eyebrow="Palabras del pasaporte" title={`${editing.slot.from} → ${editing.slot.to}`} subtitle={`Lo ve: ${editing.slot.seen.charAt(0).toLowerCase()}${editing.slot.seen.slice(1)}`} accent={editing.colour} onClose={() => setEditing(null)}>
          <LetterForm
            slot={editing.slot}
            word={of(editing.slot)}
            words={words ?? []}
            authors={authorsFor(editing.slot.kind, editing.slot.committee, editing.slot.coordi, people, termName, careers.list)}
            names={names}
            termName={termName}
            busy={busy}
            onSave={async (d) => { if (await onSave(d)) setEditing(null) }}
            onRemove={async () => {
              if (!(await confirmDialog({ title: '¿Borrar este texto?', message: 'Se borran las palabras y la firma.', confirmLabel: 'Borrar', tone: 'danger', icon: 'trash' }))) return
              if (await onRemove(editing.slot.kind, editing.slot.committee, editing.slot.coordi)) setEditing(null)
            }}
          />
        </SealModal>
      )}
    </>
  )
}

function Section({ id, icon, title, children }: { id: string; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="config-section" aria-labelledby={id}>
      <header className="config-section-head">
        <span className="config-section-icon" aria-hidden="true">{icon}</span>
        <h2 id={id}>{title}</h2>
      </header>
      {children}
    </section>
  )
}

/** One text as a letter: from whom to whom, who reads it, what it says and the signature. */
function LetterCard({ slot, word, colour, onOpen }: { slot: Slot; word: PassportWord | null; colour: string; onOpen: () => void }) {
  const signature = word ? signatureOf(word) : null
  const state = !word ? 'empty' : signature ? 'done' : 'unsigned'
  return (
    <li>
      <article className={`card letter-card ${state}`} style={{ ['--accent' as string]: colour }} aria-label={`De ${slot.from} a ${slot.to}`}>
        <header>
          <span className="letter-route">{slot.from} <ArrowRight size={13} aria-label="a" /> {slot.to}</span>
          <span className={`letter-state ${state}`}>{state === 'done' ? 'Firmado' : state === 'unsigned' ? 'Sin firma' : 'Sin escribir'}</span>
        </header>
        <p className={`letter-text${word ? '' : ' empty'}`}>{word ? word.message : 'Todavía nadie ha escrito esta carta.'}</p>
        <div className="letter-signed">
          {signature && <Signature data={signature} name={word!.kind === 'coordis' ? 'los coordis' : word!.author_name} />}
          {word && <small>{word.author_name ?? (word.kind === 'coordis' ? 'Los coordis' : 'Sin autor')}</small>}
        </div>
        <footer>
          <span className="letter-seen"><Eye size={14} aria-hidden="true" /> {slot.seen}</span>
          <button type="button" className={word ? 'ghost' : undefined} onClick={onOpen}><PenLine size={16} aria-hidden="true" /> {word ? 'Editar' : 'Escribir'}</button>
        </footer>
      </article>
    </li>
  )
}

function LetterForm({ slot, word, words, authors, names, termName, busy, onSave, onRemove }: {
  slot: Slot
  word: PassportWord | null
  words: PassportWord[]
  authors: Candidate[]
  names: string // of all the coordis: they sign the general letter together
  termName: string
  busy: boolean
  onSave: (draft: Draft) => void
  onRemove: () => void
}) {
  const together = slot.kind === 'coordis'
  const fixed = slot.kind === 'committee' || slot.kind === 'to_neos' || slot.kind === 'to_group' // the coordi whose letter it is
  const [author, setAuthor] = useState(fixed ? (authors[0]?.passport_id ?? '') : (word?.author_id ?? (authors.length === 1 ? authors[0].passport_id : '')))
  const [message, setMessage] = useState(word?.message ?? '')
  const [signature, setSignature] = useState(word ? (word.signature ?? null) : author ? uploadedSignature(words, author) : null)
  const chosen = authors.find((a) => a.passport_id === author)
  const ready = (together || Boolean(chosen?.passports)) && message.trim().length > 0
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    const base = { kind: slot.kind, committee: slot.committee, coordi_id: slot.coordi, message: message.trim() }
    onSave(together
      ? { ...base, author_id: null, author_name: null, signature: null }
      : { ...base, author_id: chosen!.passport_id, author_name: chosen!.passports!.full_name, signature })
  }
  return (
    <form className="letter-form" onSubmit={submit}>
      {together ? (
        <p className="letter-from"><span>La firman todos los coordis</span><strong>{names || 'Todavía no hay coordis'}</strong></p>
      ) : fixed ? (
        chosen?.passports && <p className="letter-from"><span>Lo escribe y lo firma</span><strong>{chosen.passports.full_name}</strong></p>
      ) : (
        <label>
          Quién lo escribió
          <select
            value={author}
            onChange={(e) => {
              setAuthor(e.target.value)
              setSignature(uploadedSignature(words, e.target.value)) // the signature belongs to a person
            }}
          >
            <option value="">Elige a la persona</option>
            {authors.map((a) => <option key={a.passport_id} value={a.passport_id}>{a.passports!.full_name} (@{a.passports!.username})</option>)}
          </select>
        </label>
      )}
      {!together && authors.length === 0 && <p className="warn">{slot.empty} Se arregla en Inductores.</p>}
      <label>
        Las palabras
        <textarea rows={7} maxLength={WORDS_MAX} value={message} onChange={(e) => setMessage(e.target.value)} />
        <small className="muted letter-count">{message.length}/{WORDS_MAX}</small>
      </label>
      <div className="letter-sign">
        <span>{together ? 'Firma de todos' : chosen?.passports ? `Firma de ${chosen.passports.full_name}` : 'Firma'}</span>
        {together ? (
          <div className="signature-sheet"><Signature data={COORDIS_FLOURISH} name="los coordis" /></div>
        ) : chosen?.passports ? (
          <SignatureUpload key={author} value={signature} name={chosen.passports.full_name} onChange={setSignature} />
        ) : (
          <p className="muted">Elige primero quién lo escribió.</p>
        )}
        <small className="muted">En el pasaporte sale como «{signerRole(slot.kind, slot.committee, termName)}».</small>
      </div>
      <div className="seal-actions">
        {word && <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={onRemove}>Borrar texto</button>}
        <button type="submit" disabled={busy || !ready}>{busy ? 'Guardando…' : together || signature ? 'Guardar' : 'Guardar sin firma'}</button>
      </div>
    </form>
  )
}
