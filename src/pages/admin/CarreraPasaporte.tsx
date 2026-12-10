import { ArrowRight, CircleAlert, CircleCheck, Contact, Eye, Feather, HeartHandshake, PenLine, Sprout, Users } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import CommitteeLogo from '../../components/CommitteeLogo'
import InfoBox from '../../components/InfoBox'
import SealModal from '../../components/SealModal'
import Signature from '../../components/Signature'
import SignaturePad from '../../components/SignaturePad'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeeOf, type Committee } from '../../lib/committees'
import { confirmDialog } from '../../lib/dialog'
import { authorsFor, NEO_COMMITTEE, signerRole, wordOf, WORDS_MAX, type Candidate, type PassportWord, type WordKind } from '../../lib/passportWords'
import { supabase } from '../../lib/supabase'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

/** What the coordinator saves of one text. */
export interface Draft { kind: WordKind; committee: string | null; message: string; author_id: string; author_name: string; signature: string | null }

// The words the passports of THIS carrera print, each signed by whoever wrote it: the coordinator writes them here, says who the author is and that
// person signs on the screen.
export default function CarreraPasaporte() {
  useCatalogVersion()
  const { event } = useAdmin()
  const [data, setData] = useState<{ termName: string; words: PassportWord[]; people: Candidate[] } | null>(null)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const termId = event?.term_id
  const load = useCallback(async () => {
    if (!supabase || !termId) return
    const w = await supabase.from('passport_words').select('term_id, kind, committee, message, author_id, author_name, signature').eq('term_id', termId)
    if (w.error) return /passport_words/.test(w.error.message) ? setMissing(true) : setError('No se pudieron cargar las palabras.')
    const [t, p] = await Promise.all([
      supabase.from('terms').select('name').eq('id', termId).maybeSingle(),
      supabase.from('passport_records').select('passport_id, committee, committee_lead, extra_committees, extra_leads, passports(full_name, username, nickname, joined_term)').eq('term_id', termId).eq('disabled', false),
    ])
    if (t.error || p.error) return setError('No se pudieron cargar las palabras.')
    await loadCatalog()
    setData({ termName: (t.data?.name as string | undefined) ?? '', words: (w.data ?? []) as PassportWord[], people: (p.data ?? []) as unknown as Candidate[] })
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
  const save = (d: Draft) => run(() => supabase!.from('passport_words').upsert({ term_id: termId, ...d }, { onConflict: 'term_id,kind,committee' }), 'No se pudo guardar el texto.')
  const remove = (kind: WordKind, committee: string | null) => run(() => {
    const q = supabase!.from('passport_words').delete().eq('term_id', termId!).eq('kind', kind)
    return committee ? q.eq('committee', committee) : q.is('committee', null)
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

interface Slot {
  kind: WordKind
  committee: string | null
  from: string
  to: string
  seen: string // who reads it in their passport
  empty: string // why nobody can be chosen as its author
}

/** The texts of an induction, in the order they are shown: the coordis', the ones of the committee of the new inductors and two for each committee. */
export function slotsOf(committees: Committee[], termName: string): { general: Slot[]; neo: Slot[]; others: { committee: Committee; slots: Slot[] }[] } {
  const pair = (c: Committee): Slot[] => [
    { kind: 'committee', committee: c.key, from: `Quien coordina ${c.name}`, to: 'su comité', seen: `Todo ${c.name}`, empty: `Nadie coordina ${c.name} todavía.` },
    { kind: 'to_lead', committee: c.key, from: `El comité ${c.name}`, to: 'quien lo coordina', seen: 'Solo quien coordina', empty: `Nadie está en ${c.name} todavía.` },
  ]
  const neo = committees.find((c) => c.key === NEO_COMMITTEE)
  return {
    general: [{ kind: 'coordis', committee: null, from: 'Los coordis', to: 'sus inductores', seen: 'Todos los inductores', empty: 'Ningún comité tiene coordi todavía.' }],
    neo: neo
      ? [
          ...pair(neo),
          { kind: 'to_neos', committee: neo.key, from: `Quien coordina ${neo.name}`, to: 'los neoinductores', seen: 'Solo los neoinductores', empty: `Nadie coordina ${neo.name} todavía.` },
          { kind: 'from_neos', committee: neo.key, from: 'Los neoinductores', to: neo.name, seen: `Todo ${neo.name}`, empty: `Nadie entró a inducción en ${termName || 'este semestre'}.` },
        ]
      : [],
    others: committees.filter((c) => c.key !== NEO_COMMITTEE).map((c) => ({ committee: c, slots: pair(c) })),
  }
}

export function CarreraPasaporteView({ eventName, termId, termName, words, people, committees, missing = false, busy, error = null, onSave, onRemove }: {
  eventName: string
  termId: string
  termName: string
  words: PassportWord[] | null // null: still loading (or the migration 0064 is missing)
  people: Candidate[]
  committees: Committee[]
  missing?: boolean
  busy: boolean
  error?: string | null
  onSave: (draft: Draft) => Promise<boolean>
  onRemove: (kind: WordKind, committee: string | null) => Promise<boolean>
}) {
  const [editing, setEditing] = useState<Slot | null>(null)
  const slots = slotsOf(committees, termName)
  const all = [...slots.general, ...slots.neo, ...slots.others.flatMap((g) => g.slots)]
  const of = (s: Slot) => wordOf(words ?? [], termId, s.kind, s.committee)
  const written = all.filter((s) => of(s)).length
  const signed = all.filter((s) => of(s)?.signature).length
  const unsigned = written - signed
  const noWelcome = !of(slots.general[0])
  const colourOf = (key: string | null) => {
    const c = committeeOf(key)
    return c ? committeeColour(c.key, c.ink, c.color) : 'var(--gold)'
  }
  const card = (s: Slot) => <LetterCard key={`${s.kind}-${s.committee}`} slot={s} word={of(s)} colour={colourOf(s.committee)} onOpen={() => setEditing(s)} />
  const neoName = committees.find((c) => c.key === NEO_COMMITTEE)?.name

  return (
    <>
      <PageTitle step={8}>Pasaporte</PageTitle>
      <InfoBox icon={<Feather size={24} aria-hidden="true" />} title="¿Qué palabras lleva el pasaporte?">
        <p>Las que se escriben las personas de esta inducción: los coordis a sus inductores, cada comité con quien lo coordina y los neoinductores con {neoName ?? 'Bienvenida'}.</p>
        <p>Cada texto sale en el pasaporte con la firma de quien lo escribió, y solo lo ve a quien va dirigido.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}
      {missing ? (
        <p className="warn">Falta aplicar la migración <span className="mono">0064_palabras_con_firma.sql</span>.</p>
      ) : !words ? (
        <p className="loading">Cargando…</p>
      ) : (
        <>
          <section className={`card step-hero ${noWelcome || unsigned || written < all.length ? 'soft' : 'full'}`} aria-label="Las palabras de los pasaportes">
            <div className="step-hero-name">
              <span className="step-hero-kicker">Pasaporte de {eventName}</span>
              <strong className="step-hero-title">{written === 0 ? 'Ningún texto todavía' : plural(written, 'texto escrito', 'textos escritos')}</strong>
            </div>
            <dl className="step-hero-stats">
              <div><dt>Escritos</dt><dd>{written}<small>/{all.length}</small></dd></div>
              <div><dt>Firmados</dt><dd>{signed}<small>/{all.length}</small></dd></div>
            </dl>
            <div className="step-hero-status" role="status">
              {!noWelcome && !unsigned && written === all.length ? (
                <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: todas las palabras están escritas y firmadas.</p>
              ) : (
                <ul className="step-issues">
                  {noWelcome && <li><CircleAlert size={17} aria-hidden="true" /> Faltan las palabras de los coordis para los pasaportes de esta inducción.</li>}
                  {unsigned > 0 && <li><CircleAlert size={17} aria-hidden="true" /> {plural(unsigned, 'texto escrito sin firma', 'textos escritos sin firma')}.</li>}
                  {written < all.length && <li><CircleAlert size={17} aria-hidden="true" /> {plural(all.length - written, 'texto por escribir', 'textos por escribir')}.</li>}
                </ul>
              )}
            </div>
          </section>

          <Section id="pw-general" icon={<Users size={20} />} title="Para todos los inductores">
            <ul className="letter-grid single">{slots.general.map(card)}</ul>
          </Section>

          {slots.neo.length > 0 && (
            <Section id="pw-neo" icon={<Sprout size={20} />} title={`${neoName} y los neoinductores`}>
              <p className="config-note muted">{neoName} es quien induce a los neoinductores: además de las dos cartas de todo comité, tiene las que se cruza con ellos.</p>
              <ul className="letter-grid">{slots.neo.map(card)}</ul>
            </Section>
          )}

          <Section id="pw-committees" icon={<HeartHandshake size={20} />} title="Los demás comités">
            <ul className="letter-committees">
              {slots.others.map(({ committee: c, slots: list }) => (
                <li key={c.key} className="card letter-committee" style={{ ['--accent' as string]: committeeColour(c.key, c.ink, c.color) }}>
                  <header>
                    <CommitteeLogo committee={c.key} size={40} label="" />
                    <h3>{c.name}</h3>
                    <span className="badge">{list.filter(of).length}/{list.length}</span>
                  </header>
                  <ul className="letter-grid">{list.map(card)}</ul>
                </li>
              ))}
            </ul>
          </Section>

          <aside className="card seal-more">
            <span className="seal-more-icon" aria-hidden="true"><Contact size={22} /></span>
            <div className="seal-more-text">
              <strong>¿No aparece la persona que va a firmar?</strong>
              <small>Quién coordina, quién está en cada comité y en qué semestre entró cada uno se decide en Inductores. Corrígelo allá y vuelve a escribir aquí.</small>
            </div>
            <div className="seal-more-links">
              <Link to="../inductores" className="btn-like">Ir a Inductores <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </aside>
        </>
      )}

      {editing && (
        <SealModal eyebrow="Palabras del pasaporte" title={`${editing.from} → ${editing.to}`} subtitle={`Lo ve: ${editing.seen.charAt(0).toLowerCase()}${editing.seen.slice(1)}`} accent={colourOf(editing.committee)} onClose={() => setEditing(null)}>
          <LetterForm
            slot={editing}
            word={of(editing)}
            authors={authorsFor(editing.kind, editing.committee, people, termName)}
            termName={termName}
            busy={busy}
            onSave={async (d) => { if (await onSave(d)) setEditing(null) }}
            onRemove={async () => {
              if (!(await confirmDialog({ title: '¿Borrar este texto?', message: 'Se borran las palabras y la firma.', confirmLabel: 'Borrar', tone: 'danger', icon: 'trash' }))) return
              if (await onRemove(editing.kind, editing.committee)) setEditing(null)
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
  const state = !word ? 'empty' : word.signature ? 'done' : 'unsigned'
  return (
    <li>
      <article className={`card letter-card ${state}`} style={{ ['--accent' as string]: colour }} aria-label={`De ${slot.from} a ${slot.to}`}>
        <header>
          <span className="letter-route">{slot.from} <ArrowRight size={13} aria-label="a" /> {slot.to}</span>
          <span className={`letter-state ${state}`}>{state === 'done' ? 'Firmado' : state === 'unsigned' ? 'Sin firma' : 'Sin escribir'}</span>
        </header>
        <p className={`letter-text${word ? '' : ' empty'}`}>{word ? word.message : 'Todavía nadie ha escrito esta carta.'}</p>
        <div className="letter-signed">
          {word?.signature && <Signature data={word.signature} name={word.author_name} />}
          {word && <small>{word.author_name ?? 'Sin autor'}</small>}
        </div>
        <footer>
          <span className="letter-seen"><Eye size={14} aria-hidden="true" /> {slot.seen}</span>
          <button type="button" className={word ? 'ghost' : undefined} onClick={onOpen}><PenLine size={16} aria-hidden="true" /> {word ? 'Editar' : 'Escribir'}</button>
        </footer>
      </article>
    </li>
  )
}

function LetterForm({ slot, word, authors, termName, busy, onSave, onRemove }: {
  slot: Slot
  word: PassportWord | null
  authors: Candidate[]
  termName: string
  busy: boolean
  onSave: (draft: Draft) => void
  onRemove: () => void
}) {
  const [author, setAuthor] = useState(word?.author_id ?? (authors.length === 1 ? authors[0].passport_id : ''))
  const [message, setMessage] = useState(word?.message ?? '')
  const [signature, setSignature] = useState(word?.signature ?? null)
  const chosen = authors.find((a) => a.passport_id === author)
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!chosen?.passports || !message.trim()) return
    onSave({ kind: slot.kind, committee: slot.committee, message: message.trim(), author_id: chosen.passport_id, author_name: chosen.passports.full_name, signature })
  }
  return (
    <form className="letter-form" onSubmit={submit}>
      <label>
        Quién lo escribió
        <select
          value={author}
          onChange={(e) => {
            setAuthor(e.target.value)
            setSignature(null) // the signature belongs to a person: another author signs again
          }}
        >
          <option value="">Elige a la persona</option>
          {authors.map((a) => <option key={a.passport_id} value={a.passport_id}>{a.passports!.full_name} (@{a.passports!.username})</option>)}
        </select>
      </label>
      {authors.length === 0 && <p className="warn">{slot.empty} Se arregla en Inductores.</p>}
      <label>
        Sus palabras
        <textarea rows={7} maxLength={WORDS_MAX} value={message} onChange={(e) => setMessage(e.target.value)} />
        <small className="muted letter-count">{message.length}/{WORDS_MAX}</small>
      </label>
      <div className="letter-sign">
        <span>{chosen?.passports ? `Firma de ${chosen.passports.full_name}` : 'Firma'}</span>
        {chosen ? <SignaturePad key={author} value={signature} onChange={setSignature} /> : <p className="muted">Elige primero quién lo escribió.</p>}
        {chosen && <small className="muted">En el pasaporte sale como «{signerRole(slot.kind, slot.committee, termName)}».</small>}
      </div>
      <div className="letter-form-actions">
        <button type="submit" disabled={busy || !chosen || !message.trim()}>{busy ? 'Guardando…' : signature ? 'Guardar' : 'Guardar sin firma'}</button>
        {word && <button type="button" className="ghost danger" disabled={busy} onClick={onRemove}>Borrar texto</button>}
      </div>
    </form>
  )
}
