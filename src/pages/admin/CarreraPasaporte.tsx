import { ArrowRight, CircleCheck, Contact, Eye, Feather, GraduationCap, HeartHandshake, PenLine, Users } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import CommitteeLogo from '../../components/CommitteeLogo'
import GroupSeal from '../../components/GroupSeal'
import InfoBox from '../../components/InfoBox'
import RichEditor from '../../components/RichEditor'
import RichWords from '../../components/RichWords'
import SealModal from '../../components/SealModal'
import Signature from '../../components/Signature'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeeOf, committeesOfRecord, type Committee } from '../../lib/committees'
import { confirmDialog } from '../../lib/dialog'
import { toneColourOf } from '../../lib/groupTone'
import {
  authorsFor, careerGroupOf, careerGroupName, COORDIS_SIGNATURE, coordisOf, isCareerCoordi, letterTitle, NEO_COMMITTEE, neoGeneration, NEOS_SIGNATURE, nickOf, signatureOf, signedName, signOff, wordOf, WORDS_MAX,
  type Candidate, type CareerGroup, type Careers, type PassportWord, type WordKind,
} from '../../lib/passportWords'
import { plainText } from '../../lib/richText'
import { photoUrl } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'
import StepGaps from '../../components/StepGaps'
import { gap } from '../../lib/gaps'

/** What the coordinator saves of one text. */
export interface Draft { kind: WordKind; committee: string | null; coordi_id: string | null; message: string; author_id: string | null; author_name: string | null; signature: null }

const NEEDS_0065 = 'Falta aplicar la migración 0065_cartas_por_coordi.sql.'

// The words the passports of THIS carrera print: the coordinator writes them here and says who the author is; each one is signed in cursive with that
// person's nickname.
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
    const w = await supabase.from('passport_words').select('term_id, kind, committee, coordi_id, message, author_id, author_name').eq('term_id', termId)
    if (w.error) {
      if (/coordi_id/.test(w.error.message)) return setMissing(NEEDS_0065)
      return /passport_words/.test(w.error.message) ? setMissing('Falta aplicar las migraciones 0064 y 0065.') : setError('No se pudieron cargar las palabras.')
    }
    const [t, p, g, c, b] = await Promise.all([
      supabase.from('terms').select('name').eq('id', termId).maybeSingle(),
      supabase.from('passport_records').select('passport_id, career, committee, committee_lead, extra_committees, extra_leads, passports(full_name, username, nickname, joined_term)').eq('term_id', termId).eq('disabled', false),
      supabase.from('career_groups').select('id, name, color').order('sort_order'),
      supabase.from('careers').select('name, group_id'),
      supabase.from('badges').select('key, group_id, image_path').eq('active', true), // the insignia of each group: its logo
    ])
    if (t.error || p.error || g.error || c.error) return setError('No se pudieron cargar las palabras.')
    await loadCatalog()
    setMissing(null)
    setData({
      termName: (t.data?.name as string | undefined) ?? '',
      words: (w.data ?? []) as PassportWord[],
      people: (p.data ?? []) as unknown as Candidate[],
      careers: {
        groups: ((g.data ?? []) as CareerGroup[]).map((group) => {
          const badge = ((b.data ?? []) as { key: string; group_id: string | null; image_path: string | null }[]).find((x) => x.group_id === group.id)
          return { ...group, badgeKey: badge?.key ?? null, badgeImage: badge?.image_path ? photoUrl(badge.image_path) : null }
        }),
        list: (c.data ?? []) as Careers['list'],
      },
    })
  }, [termId])
  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => PromiseLike<{ error: unknown }>, failure: string | ((error: unknown) => string)): Promise<boolean> {
    setBusy(true)
    setError(null)
    const r = await action()
    if (r.error) setError(typeof failure === 'string' ? failure : failure(r.error))
    else await load()
    setBusy(false)
    return !r.error
  }
  const save = (d: Draft) => run(() => supabase!.from('passport_words').upsert({ term_id: termId, ...d }, { onConflict: 'term_id,kind,committee,coordi_id' }), (e) => {
    const why = (e as { message?: string }).message ?? ''
    // a database that still stops at 700 characters (before migration 0075)
    if (/passport_words_message_check/.test(why) && d.message.trim().length > 700) return 'No se guardó: para textos de más de 700 caracteres falta aplicar la migración 0075 en Supabase.'
    // or that does not know the letter to the coordis yet
    if (d.kind === 'from_inductors' && /passport_words_(kind_|coordi_)?check/.test(why)) return 'No se guardó: para la carta a los coordis falta aplicar la migración 0080 en Supabase.'
    return 'No se pudo guardar el texto.'
  })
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
  title: string // «Palabras de Fulano para tal»
  group: string | null // the group of careers, in the letters of one
  seen: string // who reads it in their passport
  empty: string // why nobody can be chosen as its author
}

export interface Slots {
  general: Slot[]
  toCoordis: Slot[] // the one of the inductors to all the coordis
  committees: { committee: Committee; slots: Slot[] }[]
  careers: { group: CareerGroup; slots: Slot[] }[] // one box for each group of careers, whether or not it has a coordi
  stray: Slot[] // written to or from the career of somebody who is no longer a coordi of any group
  groupless: string[] // coordis whose career is in no group
}

/**
 * The texts of an induction, in the order they are shown: the one of all the coordis; the ones of each committee (a letter from and to each of its
 * coordis; in the committee of the new inductors, also one from them to each member); and the ones of each group of careers with its coordi (`isCareerCoordi`). A text
 * already written for somebody who no longer coordinates keeps its card, so that it can be seen and removed.
 */
export function slotsOf(committees: Committee[], people: Candidate[], careers: Careers, words: PassportWord[], termId: string, termName: string): Slots {
  const nameOf = (id: string) => {
    const person = people.find((p) => p.passport_id === id)
    return person ? nickOf(person) : 'alguien que ya no coordina'
  }
  const coordis = coordisOf(people)
  const written = (kinds: WordKind[], committee: string | null) => words.filter((w) => w.term_id === termId && kinds.includes(w.kind) && (w.committee ?? null) === committee)
  // who signs a written letter; while it is empty, who the title expects
  const authorOf = (kind: WordKind, committee: string | null, coordi: string | null) => wordOf(words, termId, kind, committee, coordi)?.author_name ?? null
  const slot = (kind: WordKind, committee: string | null, coordi: string | null, group: string | null, seen: string, empty: string): Slot =>
    ({ kind, committee, coordi, group, seen, empty, title: letterTitle(kind, committee, { coordi: coordi ? nameOf(coordi) : null, author: kind === 'coordis' ? null : kind === 'from_neos' ? neoGeneration(termName) : authorOf(kind, committee, coordi), group }) })

  const of = (c: Committee): Slot[] => {
    const kinds: WordKind[] = ['committee', 'to_lead']
    const now = coordis.filter((p) => committeesOfRecord(p).some((m) => m.key === c.key && m.lead)).map((p) => p.passport_id)
    const old = written(kinds, c.key).map((w) => w.coordi_id ?? null).filter((id) => id === null || !now.includes(id))
    const ids: (string | null)[] = now.length || old.length ? [...now, ...new Set(old)] : [null]
    // each kind in turn, so that the letters of two coordis sit side by side
    const slots = kinds.flatMap((kind) => ids.map((id) => {
      if (kind === 'committee') return slot(kind, c.key, id, null, `Todo ${c.name}`, `Nadie coordina ${c.name} todavía.`)
      return slot(kind, c.key, id, null, id ? `Solo ${nameOf(id)}` : 'Solo quien coordina', `Nadie más está en ${c.name} todavía.`)
    }))
    if (c.key !== NEO_COMMITTEE) return slots
    // the new inductors write to EACH member of their committee, and only that member reads it
    const members = [...people].filter((p) => p.passports && committeesOfRecord(p).some((m) => m.key === c.key)).sort((x, y) => nickOf(x).localeCompare(nickOf(y), 'es'))
    const left = written(['from_neos'], c.key).map((w) => w.coordi_id ?? '').filter((id) => id && !members.some((p) => p.passport_id === id))
    const receivers: (string | null)[] = members.length || left.length ? [...members.map((p) => p.passport_id), ...new Set(left)] : [null]
    return [...slots, ...receivers.map((id) => slot('from_neos', c.key, id, null, id ? `Solo ${nameOf(id)}` : 'Solo cada persona del comité', `Nadie está en ${c.name} todavía.`))]
  }

  const groupOf = (p: Candidate) => careerGroupOf(p.career, careers.list)
  const letters = written(['to_group', 'from_group'], null)
  const heads = coordis.filter(isCareerCoordi) // who writes to a career: not whoever only coordinates the committee of the new inductors
  const neoName = committees.find((c) => c.key === NEO_COMMITTEE)?.name ?? 'Bienvenida'
  const nobodyHeads = (group: string) => `${group} todavía no tiene coordi: es quien estudia ahí y coordina un comité distinto de ${neoName}.`
  const pair = (id: string | null, group: CareerGroup): Slot[] => [
    slot('to_group', null, id, group.name, `Los inductores de ${group.name}`, nobodyHeads(group.name)),
    slot('from_group', null, id, group.name, id ? `Solo ${nameOf(id)}` : 'Solo su coordi', id ? `Nadie más es de ${group.name} en esta inducción.` : nobodyHeads(group.name)),
  ]
  const placed = new Set<string>()
  const boxes = careers.groups.map((group) => {
    const now = heads.filter((p) => groupOf(p) === group.id).map((p) => p.passport_id)
    // a letter of somebody of this group who stopped coordinating stays in its box
    const old = letters.map((w) => w.coordi_id ?? '').filter((id) => id && !now.includes(id) && people.some((p) => p.passport_id === id && groupOf(p) === group.id))
    const ids = [...now, ...new Set(old)]
    ids.forEach((id) => placed.add(id))
    const slots = ids.length
      ? (['to_group', 'from_group'] as const).flatMap((kind) => ids.map((id) => pair(id, group).find((s) => s.kind === kind)!))
      : pair(null, group)
    return { group, slots }
  })

  return {
    general: [slot('coordis', null, null, null, 'Los inductores, no los coordis', 'Ningún comité tiene coordi todavía.')],
    toCoordis: [slot('from_inductors', null, null, null, 'Solo los coordis', 'No hay ningún inductor que no sea coordi en esta inducción.')],
    committees: committees.map((c) => ({ committee: c, slots: of(c) })),
    careers: boxes,
    stray: letters.filter((w) => w.coordi_id && !placed.has(w.coordi_id)).map((w) => slot(w.kind, null, w.coordi_id!, null, `Solo se ve si ${nameOf(w.coordi_id!)} vuelve a un grupo`, 'Ya no tiene grupo de carrera.')),
    groupless: heads.filter((p) => !groupOf(p)).map(nickOf),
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
  const all = [...slots.general, ...slots.toCoordis, ...slots.committees.flatMap((g) => g.slots), ...slots.careers.flatMap((g) => g.slots), ...slots.stray]
  const generation = neoGeneration(termName)
  // what the new inductors write is signed by their generation, whatever name was saved with it
  const of = (s: Slot) => {
    const word = wordOf(words ?? [], termId, s.kind, s.committee, s.coordi)
    return word && s.kind === 'from_neos' && generation ? { ...word, author_name: generation } : word
  }
  const texts = all.filter((s) => of(s)).length
  const signed = all.filter((s) => { const w = of(s); return w && signatureOf(w) }).length
  const unsigned = texts - signed
  const noWelcome = !of(slots.general[0])
  const between = [...slots.general, ...slots.toCoordis] // what the coordis write to everybody else, and what they get back
  const complete = !noWelcome && !unsigned && texts === all.length
  const colourOf = (key: string) => {
    const c = committeeOf(key)
    return c ? committeeColour(c.key, c.ink, c.color) : 'var(--gold)'
  }
  const names = coordisOf(people).map(nickOf).join(' · ')
  const card = (s: Slot, colour: string) => <LetterCard key={`${s.kind}-${s.committee}-${s.coordi}-${s.group}`} slot={s} word={of(s)} colour={colour} onOpen={() => setEditing({ slot: s, colour })} />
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
        <p>Son pequeños mensajes para los coordis, los comités y las carreras: una manera de decirles «vimos todo lo que hiciste».</p>
        <p>Pocas líneas que guardan lo mucho que se puso en esta inducción, para volver a leerlas cuando haga falta.</p>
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
                <StepGaps
                  gaps={[
                    ...(noWelcome ? [{ label: 'Faltan las palabras de los coordis para los pasaportes de esta inducción' }] : []),
                    ...(unsigned > 0 ? [gap(unsigned, 'texto escrito sin firma', 'textos escritos sin firma')] : []),
                    ...(texts < all.length ? [gap(all.length - texts, 'texto por escribir', 'textos por escribir')] : []),
                  ]}
                />
              )}
            </div>
          </section>

          <Section id="pw-general" icon={<Users size={20} />} title="Coordis e inductores">
            <div className="card letter-committee" style={{ ['--accent' as string]: 'var(--gold)' }}>
              <header>
                <h3>Toda la inducción</h3>
                <span className="letter-committee-count">{between.filter(of).length}/{between.length}</span>
              </header>
              <ul className="letter-grid">{between.map((s) => card(s, 'var(--gold)'))}</ul>
            </div>
          </Section>

          <Section id="pw-committees" icon={<HeartHandshake size={20} />} title="Comités">
            <div className="letter-committees">{slots.committees.map(box)}</div>
          </Section>

          <Section id="pw-careers" icon={<GraduationCap size={20} />} title="Grupos de carrera">
            {slots.groupless.length > 0 && <p className="warn">La carrera de {slots.groupless.join(', ')} no está en ningún grupo: revísala en Inductores o en Carreras y temáticas.</p>}
            <div className="letter-committees">
              {slots.careers.map(({ group, slots: list }) => {
                // the same colour and seal the group has in «Carreras y temáticas»
                const colour = toneColourOf(careers.groups, group, (id) => careers.groups.find((x) => x.id === id)?.badgeKey)
                return (
                  <div key={group.id} className="card letter-committee" style={{ ['--accent' as string]: colour }}>
                    <header>
                      <span className="letter-committee-logo group">
                        <GroupSeal groupKey={group.badgeKey ?? undefined} imageUrl={group.badgeImage} initial={group.name} color="color-mix(in srgb, var(--accent) 82%, var(--pass-navy))" size={56} label={`Logo de ${group.name}`} />
                      </span>
                      <h3>{group.name}</h3>
                      <span className="letter-committee-count">{list.filter(of).length}/{list.length}</span>
                    </header>
                    <ul className="letter-grid">{list.map((s) => card(s, colour))}</ul>
                  </div>
                )
              })}
            </div>
            {slots.stray.length > 0 && <ul className="letter-grid">{slots.stray.map((s) => card(s, 'var(--gold)'))}</ul>}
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
        <SealModal eyebrow="Palabras del pasaporte" title={editing.slot.title} subtitle={`Lo ve: ${editing.slot.seen.charAt(0).toLowerCase()}${editing.slot.seen.slice(1)}`} accent={editing.colour} onClose={() => setEditing(null)}>
          <LetterForm
            slot={editing.slot}
            word={of(editing.slot)}
            authors={authorsFor(editing.slot.kind, editing.slot.committee, editing.slot.coordi, people, careers.list)}
            names={names}
            generation={generation}
            termName={termName}
            group={editing.slot.group ?? careerGroupName(people.find((p) => p.passport_id === editing.slot.coordi)?.career, careers)}
            busy={busy}
            onSave={async (d) => { if (await onSave(d)) setEditing(null) }}
            onRemove={async () => {
              if (!(await confirmDialog({ title: '¿Borrar este texto?', message: 'Se borran las palabras de esta carta.', confirmLabel: 'Borrar', tone: 'danger', icon: 'trash' }))) return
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

/** How a letter ends: the nickname in cursive over the line, in whose name it is written and who writes it. */
function SignedBy({ kind, committee, group, signature, name }: { kind: WordKind; committee: string | null; group: string | null; signature: string | null; name: string }) {
  return (
    <>
      {signature && <Signature name={signature} />}
      <span className="signed-role">{signOff(kind, committee, group)}</span>
      {name && <strong>{name}</strong>}
    </>
  )
}

/** One text as a letter: whose words for whom, who reads it, what it says and how it is signed. */
function LetterCard({ slot, word, colour, onOpen }: { slot: Slot; word: PassportWord | null; colour: string; onOpen: () => void }) {
  const signature = word ? signatureOf(word) : null
  const state = !word ? 'empty' : signature ? 'done' : 'unsigned'
  return (
    <li>
      <article className={`card letter-card ${state}`} style={{ ['--accent' as string]: colour }} aria-label={slot.title}>
        <header>
          <span className="letter-route">{slot.title}</span>
          <span className={`letter-state ${state}`}>{state === 'done' ? 'Firmado' : state === 'unsigned' ? 'Sin firma' : 'Sin escribir'}</span>
        </header>
        <p className={`letter-text${word ? '' : ' empty'}`}>{word ? <RichWords text={word.message} /> : 'Todavía nadie ha escrito esta carta.'}</p>
        <div className="letter-signed">
          {word && <SignedBy kind={slot.kind} committee={slot.committee} group={slot.group} signature={signature} name={word.kind === 'from_neos' ? '' : (signedName(word) ?? (word.kind === 'coordis' ? '' : 'Sin autor'))} />}
        </div>
        <footer>
          <span className="letter-seen"><Eye size={14} aria-hidden="true" /> {slot.seen}</span>
          <button type="button" className={word ? 'ghost' : undefined} onClick={onOpen}><PenLine size={16} aria-hidden="true" /> {word ? 'Editar' : 'Escribir'}</button>
        </footer>
      </article>
    </li>
  )
}

function LetterForm({ slot, word, authors, names, generation, termName, group, busy, onSave, onRemove }: {
  slot: Slot
  word: PassportWord | null
  authors: Candidate[]
  names: string // of all the coordis: they sign the general letter together
  generation: string | null // of the new inductors: it signs what they write to the Chalecómite
  termName: string
  group: string | null // the group of careers of the coordi
  busy: boolean
  onSave: (draft: Draft) => void
  onRemove: () => void
}) {
  const fromNeos = slot.kind === 'from_neos'
  const together = slot.kind === 'coordis' || fromNeos // signed by all of them: nobody is chosen
  const nobody = fromNeos && !slot.coordi // there is nobody in the committee to receive it
  const fixed = slot.kind === 'committee' || slot.kind === 'to_group' // the coordi whose letter it is
  const [author, setAuthor] = useState(fixed ? (authors[0]?.passport_id ?? '') : (word?.author_id ?? (authors.length === 1 ? authors[0].passport_id : '')))
  const [message, setMessage] = useState(word?.message ?? '')
  const chosen = authors.find((a) => a.passport_id === author)
  const signature = fromNeos ? (generation ?? NEOS_SIGNATURE) : together ? COORDIS_SIGNATURE : chosen ? nickOf(chosen) : null
  const over = message.trim().length > WORDS_MAX // the marks of the format count too
  const ready = !nobody && Boolean(together || chosen) && plainText(message).trim().length > 0 && !over
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    const base = { kind: slot.kind, committee: slot.committee, coordi_id: slot.coordi, message: message.trim(), signature: null }
    onSave(together ? { ...base, author_id: null, author_name: fromNeos ? generation : null } : { ...base, author_id: chosen!.passport_id, author_name: nickOf(chosen!) })
  }
  return (
    <form className="letter-form" onSubmit={submit}>
      {fromNeos ? (
        <p className="letter-from"><span>La firma toda la generación</span><strong>{generation ?? NEOS_SIGNATURE}</strong></p>
      ) : together ? (
        <p className="letter-from"><span>La firman todos los coordis</span><strong>{names || 'Todavía no hay coordis'}</strong></p>
      ) : fixed ? (
        chosen && <p className="letter-from"><span>Lo escribe y lo firma</span><strong>{nickOf(chosen)}</strong></p>
      ) : (
        <label>
          Quién lo escribió
          <select value={author} onChange={(e) => setAuthor(e.target.value)}>
            <option value="">Elige a la persona</option>
            {authors.map((a) => <option key={a.passport_id} value={a.passport_id}>{nickOf(a)} (@{a.passports!.username})</option>)}
          </select>
        </label>
      )}
      {(nobody || (!together && authors.length === 0)) && <p className="warn">{slot.empty} Se arregla en Inductores.</p>}
      {fromNeos && !generation && <p className="warn">Ninguna generación tiene el semestre {termName}: ponlo en Generaciones y la firma sale con su nombre.</p>}
      <div className="letter-words">
        <span aria-hidden="true">Las palabras</span>
        <RichEditor label="Las palabras" value={message} onChange={setMessage} />
        <small className={`muted letter-count${over ? ' over' : ''}`}>{message.length}/{WORDS_MAX}</small>
      </div>
      <div className="letter-sign">
        <span>Así termina en el pasaporte</span>
        <div className="signature-sheet">
          {signature ? (
            <SignedBy kind={slot.kind} committee={slot.committee} group={group} signature={signature} name={fromNeos ? '' : together ? names : signature} />
          ) : (
            <p className="muted">Elige primero quién lo escribió.</p>
          )}
        </div>
      </div>
      <div className="seal-actions">
        {word && <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={onRemove}>Borrar texto</button>}
        <button type="submit" disabled={busy || !ready}>{busy ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  )
}
