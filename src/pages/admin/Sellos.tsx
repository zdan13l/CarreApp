import { ArrowRight, Baby, GraduationCap, ListFilter, MapPin, Network, Palette, Shapes, Stamp, type LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CommitteeLogo from '../../components/CommitteeLogo'
import CommitteeLogoEditor from '../../components/CommitteeLogoEditor'
import CustomSealsManager from '../../components/CustomSealsManager'
import ElementSeal, { sealNote } from '../../components/ElementSeal'
import GenerationSeals, { LogoSeal } from '../../components/GenerationSeal'
import GroupSeal from '../../components/GroupSeal'
import InfoBox from '../../components/InfoBox'
import SealCard from '../../components/SealCard'
import SealEditor, { type SealDesign, type SealImage } from '../../components/SealEditor'
import SealModal from '../../components/SealModal'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { hslToHex } from '../../lib/color'
import { removeCommitteeLogo, saveCommitteeLogo } from '../../lib/committeeLogo'
import { allCommittees, committeeColour, hasFileLogo, type Committee } from '../../lib/committees'
import { usesMythology } from '../../lib/eventSealStore'
import { imageUrl, removeEventSeal, saveEventSeal, type EventSeal, type SealShape } from '../../lib/eventSeals'
import { loadGenerationRows, resetGenerationSeal, saveGenerationSeal } from '../../lib/generations'
import { toneColourOf } from '../../lib/groupTone'
import { loadElementsAndSeals, SECTIONS, sectionOf, type SealElement, type SealSection } from '../../lib/sealElements'
import { logoAccent, logoOfGeneration, type GenerationRow } from '../../lib/seals'
import { photoUrl } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { byYear } from './Generaciones'
import PageTitle from './PageTitle'

export interface EventOption {
  id: string
  name: string
  code: string | null
  is_test: boolean
  term_id: string | null
  coordinator_id: string | null
  phase: string
}
/** What the workshop knows of ONE inducción (carrera): its elements that can carry a seal and the seals already made for them. */
export interface SealBlock {
  event: EventOption
  elements: SealElement[]
  seals: EventSeal[]
}
export interface WorkshopGroup {
  id: string
  name: string
  color?: string | null
  badge: { key: string; image_path: string | null } | null
}

export const eventLabel = (e: EventOption) => (e.is_test ? 'Carrera de prueba' : e.code && !e.name.includes(e.code) ? `${e.code} ${e.name}` : e.name)

const ICON: Record<string, LucideIcon> = { generation: Baby, group: GraduationCap, committee: Network, theme: Palette, subtheme: Shapes, base: MapPin }
const NAME: Record<string, [string, string]> = {
  generation: ['generación', 'generaciones'],
  group: ['grupo', 'grupos'],
  committee: ['comité', 'comités'],
  theme: ['temática', 'temáticas'],
  subtheme: ['subtemática', 'subtemáticas'],
  base: ['base', 'bases'],
}
const plural = (kind: string, n: number) => `${n} ${NAME[kind][n === 1 ? 0 : 1]}`
const accentOf = (color: string | null | undefined): CSSProperties => ({ ['--accent' as string]: color ?? 'var(--gold)' })

type Saved = Promise<string | null> // what a workshop action answers: the text of the error, or null when it went well

export interface SellosViewProps {
  kind: SealSection
  onKind: (kind: SealSection) => void
  eventId: string | null // null: ALL the inducciones (the default)
  onEvent: (id: string | null) => void
  events: EventOption[]
  blocks: SealBlock[]
  generations: GenerationRow[]
  groups: WorkshopGroup[]
  committees: Committee[]
  open: string | null
  onOpen: (key: string | null) => void
  error: string | null
  missing: boolean
  loading: boolean
  onSaveGeneration: (g: GenerationRow, shape: SealShape, color: string, image: SealImage) => Saved
  onResetGeneration: (g: GenerationRow) => Saved
  onSaveCommittee: (c: Committee, blob: Blob) => Saved
  onResetCommittee: (c: Committee) => Saved
  onSaveElement: (event: EventOption, element: SealElement, seal: EventSeal | undefined, shape: SealShape, color: string, image: SealImage) => Saved
  onResetElement: (seal: EventSeal) => Saved
  onSealsChanged?: () => Promise<void> // the seals of the bases were uploaded, edited or deleted: read everything again
}

// GLOBAL — the SEAL WORKSHOP: the only place where seals are created and changed. A seal is made FOR something: a generation, a group of careers (its
// insignia), a committee, a theme, a subtheme or a base. The first three are permanent and valid in every inducción; the other three belong to ONE
// inducción (carrera) and the database refuses them for an element of another carrera. The screen opens on ALL the inducciones at once (the default)
// and one of them can be chosen to see only its own. The sections of the panel (Temática, Bases, Coordis y comités, Generaciones) only SHOW the seals
// that belong to them.
export default function Sellos() {
  useCatalogVersion()
  const [params, setParams] = useSearchParams()
  const kind = (SECTIONS.some((s) => s.kind === params.get('kind')) ? params.get('kind') : 'generation') as SealSection
  const eventId = params.get('event') || null
  const [events, setEvents] = useState<EventOption[]>([])
  const [blocks, setBlocks] = useState<SealBlock[]>([])
  const [generations, setGenerations] = useState<GenerationRow[]>([])
  const [groups, setGroups] = useState<WorkshopGroup[]>([])
  const [open, setOpen] = useState<string | null>(() => {
    const ref = params.get('ref')
    if (!ref) return null
    return SECTIONS.find((s) => s.kind === params.get('kind'))?.perCarrera ? (params.get('event') ? `${params.get('event')}:${ref}` : null) : ref
  })
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!supabase) return
    const full = await supabase.from('events').select('id, name, code, is_test, term_id, coordinator_id, phase').order('created_at', { ascending: false })
    const list = full.error ? [] : ((full.data ?? []) as EventOption[])
    setEvents(list)
    const gen = await loadGenerationRows()
    if (gen) setGenerations(gen)
    const [g0, b] = await Promise.all([supabase.from('career_groups').select('id, name, color').order('sort_order'), supabase.from('badges').select('key, group_id, image_path').eq('active', true)])
    const g = g0.error ? await supabase.from('career_groups').select('id, name').order('sort_order') : g0 // before migration 0056 (the colour of the groups)
    const badges = (b.error ? [] : (b.data ?? [])) as { key: string; group_id: string | null; image_path: string | null }[]
    setGroups(((g.data ?? []) as { id: string; name: string; color?: string | null }[]).map((x) => ({ ...x, badge: badges.find((y) => y.group_id === x.id) ?? null })))
    if (list.length > 0) {
      const probe = await supabase.from('event_seals').select('id', { count: 'exact', head: true }).eq('event_id', list[0].id)
      if (probe.error) setMissing(true)
      else setBlocks(await Promise.all(list.map(async (event) => ({ event, ...(await loadElementsAndSeals(event)) }))))
    } else setBlocks([])
    setLoading(false)
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const go = (next: Record<string, string | null>) => {
    const q = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) (v === null ? q.delete(k) : q.set(k, v))
    setParams(q, { replace: true })
  }
  const finish = async (err: string | null) => {
    setError(err)
    if (!err) setOpen(null)
    await load()
    await loadCatalog() // the passports and the screens read the seals from the catalog
    return err
  }

  return (
    <SellosView
      kind={kind}
      onKind={(k) => { setOpen(null); setError(null); go({ kind: k, ref: null }) }}
      eventId={eventId}
      onEvent={(id) => { setOpen(null); go({ event: id, ref: null }) }}
      events={events}
      blocks={blocks}
      generations={generations}
      groups={groups}
      committees={allCommittees()}
      open={open}
      onOpen={setOpen}
      error={error}
      missing={missing}
      loading={loading}
      onSaveGeneration={async (g, shape, color, image) => finish(await saveGenerationSeal(g, { shape, color }, image))}
      onResetGeneration={async (g) => finish(await resetGenerationSeal(g))}
      onSaveCommittee={async (c, blob) => finish(await saveCommitteeLogo(c.key, c.logoPath, blob))}
      onResetCommittee={async (c) => finish(await removeCommitteeLogo(c.key, c.logoPath))}
      onSaveElement={async (event, e, seal, shape, color, image) => finish(await saveEventSeal(seal, { event_id: event.id, kind: e.kind, ref: e.ref, shape, color }, image))}
      onResetElement={async (seal) => finish(await removeEventSeal(seal))}
      onSealsChanged={async () => { await load(); await loadCatalog() }}
    />
  )
}

export function SellosView(p: SellosViewProps) {
  const { kind } = p
  const section = sectionOf(kind)!
  const shownBlocks = p.eventId ? p.blocks.filter((b) => b.event.id === p.eventId) : p.blocks
  const elementsOf = (b: SealBlock, k: SealSection) => b.elements.filter((e) => e.kind === k)
  const countOf = (k: SealSection): number =>
    k === 'generation' ? p.generations.length : k === 'group' ? p.groups.length : k === 'committee' ? p.committees.length : shownBlocks.reduce((n, b) => n + elementsOf(b, k).length, 0)

  const close = () => p.onOpen(null)
  // the seal being edited opens in a pop-up over the page (only one at a time): each card that is open leaves its editor here
  let modal: ReactNode = null

  /** The card of one element (a theme, a subtheme, a base) of one inducción. */
  const elementCard = (event: EventOption, e: SealElement, seals: EventSeal[], i: number, eyebrow?: string) => {
    const locked = event.phase === 'archived'
    const seal = seals.find((x) => x.kind === e.kind && x.ref === e.ref)
    const key = `${event.id}:${e.ref}`
    const design: SealDesign | null = seal ? { shape: seal.shape, color: seal.color, imagePath: seal.image_path, imageUrl: imageUrl(seal.image_path) } : null
    const hasDefault = e.kind === 'subtheme' || e.kind === 'base'
    // the seal the app brings (the drawings of Mitologías) is named by the induction that uses it: «el de 2710»
    const brought = hasDefault && usesMythology(event.id)
    const ofInduction = `de ${event.code ?? (event.is_test ? 'prueba' : eventLabel(event))}`
    if (p.open === key && !locked)
      modal = (
        <SealModal key={key} eyebrow={`Sello de la ${NAME[e.kind][0]}`} title={e.name} subtitle={eventLabel(event)} accent={seal?.color} onClose={close}>
          <SealEditor
            name={e.name}
            design={design}
            defaultColor={hslToHex((i * 47 + 20) % 360, 62, 40)}
            others={seals.filter((x) => x.kind === e.kind && x.ref !== e.ref)}
            resetLabel={brought ? `Volver al ${ofInduction}` : 'Quitar sello'}
            onReset={seal ? () => p.onResetElement(seal) : undefined}
            onSave={(shape, color, image: SealImage) => p.onSaveElement(event, e, seal, shape, color, image)}
            onCancel={close}
          />
        </SealModal>
      )
    return (
      <SealCard
        key={key}
        art={<ElementSeal element={e} seal={seal} size={84} induction={event.code} />}
        eyebrow={eyebrow}
        title={e.name}
        note={sealNote(e, seal, usesMythology(event.id))}
        accent={accentOf(seal?.color)}
        action={seal || brought ? 'Editar' : 'Crear sello'}
        disabled={locked}
        popup
        onToggle={() => p.onOpen(key)}
        zoom={{ art: <ElementSeal element={e} seal={seal} size={220} induction={event.code} />, eyebrow: `Sello de la ${NAME[e.kind][0]}`, subtitle: eventLabel(event), color: seal?.color }}
      />
    )
  }

  if (p.missing) return <p className="warn">Falta aplicar la migración 0037 (sellos propios de cada carrera).</p>

  return (
    <>
      <PageTitle>Sellos</PageTitle>
      <InfoBox icon={<Stamp size={24} aria-hidden="true" />} title="¿Qué es un sello?">
        <p>Un sello es una pequeña representación de inducción en el pasaporte y en la carrera.</p>
        <p>Aquí, en el taller se crean, y se editan todos los sellos, los sellos permanentes para todas las inducciones son los de las generaciones, los grupos y los comités, mientras que, los de la temática, las subtemáticas y las bases pertenecen a una inducción en especial.</p>
        <p>Cada base imprime su sello en el pasaporte de quien pase por allí.</p>
      </InfoBox>
      {p.error && <p className="error" role="alert">{p.error}</p>}

      <div className="seal-tabs" role="tablist" aria-label="Para qué es el sello">
        {SECTIONS.map((s) => {
          const Icon = ICON[s.kind]
          return (
            <button key={s.kind} type="button" role="tab" aria-selected={s.kind === kind} className={`action-tab${s.kind === kind ? ' on' : ''}`} onClick={() => p.onKind(s.kind)}>
              <Icon size={20} aria-hidden="true" />
              <span><strong>{s.title}</strong><small>{plural(s.kind, countOf(s.kind))}</small></span>
            </button>
          )
        })}
      </div>

      {section.perCarrera && p.events.length > 0 && (
        // the inducciones as chips, each with how many of this section it has: «Todas» first (the default)
        <div className="induction-filter">
          <span className="induction-filter-label" id="induction-filter-label"><ListFilter size={16} aria-hidden="true" />Inducción</span>
          <div className="induction-chips" role="radiogroup" aria-labelledby="induction-filter-label">
          {[{ id: null as string | null, label: 'Todas las inducciones', n: p.blocks.reduce((n, b) => n + elementsOf(b, kind).length, 0), archived: false }, ...p.events.map((e) => ({ id: e.id as string | null, label: eventLabel(e), n: elementsOf(p.blocks.find((b) => b.event.id === e.id) ?? { event: e, elements: [], seals: [] }, kind).length, archived: e.phase === 'archived' }))].map((o) => (
            <button key={o.id ?? 'all'} type="button" role="radio" aria-checked={p.eventId === o.id} className={`induction-chip${p.eventId === o.id ? ' on' : ''}${o.archived ? ' archived' : ''}`} onClick={() => p.onEvent(o.id)} title={o.archived ? 'Finalizada: solo lectura' : undefined}>
              {o.label}
              <span className="induction-count">{o.n}</span>
            </button>
          ))}
          </div>
        </div>
      )}

      {kind === 'generation' ? (
        <>
          <ul className="seal-grid">
            {[...p.generations].sort(byYear).map((g, i) => {
              const design: SealDesign | null = g.shape && g.color ? { shape: g.shape as SealShape, color: g.color, imagePath: g.image_path, imageUrl: g.image_path ? photoUrl(g.image_path) : null } : null
              const entered = g.term ? `Entraron en ${g.term}` : 'Sin semestre de entrada'
              const logo = logoOfGeneration(g.key)
              const ink = g.color ?? (logo ? logoAccent(logo) : g.ink >= 1 && g.ink <= 5 ? `var(--ink-${g.ink})` : null)
              if (p.open === g.key)
                modal = (
                  <SealModal key={g.key} eyebrow="Sello de la generación" title={g.name} subtitle={entered} accent={ink ?? undefined} onClose={close}>
                    <SealEditor
                      name={g.name}
                      design={design}
                      fallbackImage={logo ? null : g.source_file}
                      builtIn={logo ? <LogoSeal logo={logo} name={g.name} size={200} /> : undefined}
                      defaultColor={hslToHex((i * 53 + 15) % 360, 62, 40)}
                      resetLabel="Volver al de siempre"
                      onReset={g.shape ? () => p.onResetGeneration(g) : undefined}
                      onSave={(shape, color, image: SealImage) => p.onSaveGeneration(g, shape, color, image)}
                      onCancel={close}
                    />
                  </SealModal>
                )
              return (
                <SealCard
                  key={g.key}
                  art={g.shape || g.kind || logoOfGeneration(g.key) ? <GenerationSeals generation={g.name} size={84} wide /> : <span className="ink-seal" aria-hidden="true">{g.name.trim().charAt(0).toUpperCase()}</span>}
                  title={g.name}
                  note={entered}
                  accent={accentOf(ink)}
                  action={g.shape || g.kind || logoOfGeneration(g.key) ? 'Editar' : 'Crear sello'}
                  popup
                  onToggle={() => p.onOpen(g.key)}
                  zoom={{ art: g.shape || g.kind || logoOfGeneration(g.key) ? <GenerationSeals generation={g.name} size={220} wide /> : <span className="ink-seal big" aria-hidden="true">{g.name.trim().charAt(0).toUpperCase()}</span>, eyebrow: 'Sello de la generación', color: ink ?? undefined }}
                />
              )
            })}
          </ul>
          <SealMore icon={Baby} title="¿Falta una generación?" text="Las generaciones nuevas, su nombre y el semestre en que entraron se manejan en Generaciones." links={[['/admin/generaciones', 'Ir a Generaciones']]} />
        </>
      ) : kind === 'committee' ? (
        <>
          <ul className="seal-grid">
            {p.committees.map((c) => {
              const note = c.logoPath ? 'Logo hecho con su imagen' : hasFileLogo(c.key) ? 'Su logo de siempre' : 'Sin logo todavía: un aro con su inicial'
              const colour = committeeColour(c.key, c.ink, c.color)
              if (p.open === c.key)
                modal = (
                  <SealModal key={c.key} eyebrow="Logo del comité" title={c.name} subtitle={note} accent={colour} onClose={close}>
                    <CommitteeLogoEditor
                      committee={c}
                      resetLabel={hasFileLogo(c.key) ? 'Volver al de siempre' : 'Quitar imagen'}
                      onSave={(blob) => p.onSaveCommittee(c, blob)}
                      onReset={c.logoPath ? () => p.onResetCommittee(c) : undefined}
                      onCancel={close}
                    />
                  </SealModal>
                )
              return (
                <SealCard
                  key={c.key}
                  art={<CommitteeLogo committee={c.key} size={84} label={`Logo del comité ${c.name}`} />}
                  title={c.name}
                  note={note}
                  accent={accentOf(colour)}
                  action={c.logoPath ? 'Cambiar imagen' : 'Subir imagen'}
                  popup
                  onToggle={() => p.onOpen(c.key)}
                  zoom={{ art: <CommitteeLogo committee={c.key} size={220} label={`Logo del comité ${c.name}`} />, eyebrow: 'Logo del comité', color: colour }}
                />
              )
            })}
          </ul>
          <SealMore icon={Network} title="¿Falta un comité o quieres cambiar su color?" text="Los comités nuevos, su color y su descripción se manejan en Comités." links={[['/admin/comites', 'Ir a Comités']]} />
        </>
      ) : kind === 'group' ? (
        <>
          <ul className="seal-grid">
            {p.groups.map((g) => {
              const tone = toneColourOf(p.groups, g, (id) => p.groups.find((x) => x.id === id)?.badge?.key)
              const seal = (size: number) => <GroupSeal groupKey={g.badge?.key} imageUrl={g.badge?.image_path ? photoUrl(g.badge.image_path) : null} initial={g.name} color="var(--accent, var(--gold))" size={size} label={`Sello de ${g.name}`} />
              return (
                <SealCard
                  key={g.id}
                  art={seal(84)}
                  title={g.name}
                  note={g.badge ? undefined : 'Su inicial, hasta que tenga insignia'}
                  accent={accentOf(tone)}
                  zoom={{ art: seal(220), eyebrow: 'Sello del grupo de carreras', color: tone }}
                />
              )
            })}
          </ul>
          <SealMore
            icon={GraduationCap}
            title="¿De dónde sale este sello?"
            text="Del icono central de la insignia de cada grupo, en el color del grupo: no se edita aquí."
            links={[['/admin/insignias', 'Subir la imagen en Insignias'], ['/admin/programas', 'Cambiar el color en Carreras y temáticas']]}
          />
        </>
      ) : p.loading ? (
        <p className="muted">Cargando…</p>
      ) : p.events.length === 0 ? (
        <p className="muted">Todavía no hay inducciones: crea una carrera para hacerle sus sellos.</p>
      ) : shownBlocks.length === 0 ? (
        <p className="warn">No se encontró esa inducción: elige otra o vuelve a «Todas las inducciones».</p>
      ) : (
        kind === 'theme' && !p.eventId ? (
          // there is ONE seal per theme and one theme per carrera: with all the inducciones they are shown together, in one grid
          (() => {
            const cards = shownBlocks.flatMap(({ event, elements, seals }) => elements.filter((e) => e.kind === kind).map((e) => ({ event, e, seals })))
            return cards.length === 0 ? (
              <p className="muted">Ninguna carrera tiene temática todavía.</p>
            ) : (
              <ul className="seal-grid">{cards.map(({ event, e, seals }, i) => elementCard(event, e, seals, i, `${eventLabel(event)}${event.phase === 'archived' ? ' · finalizada' : ''}`))}</ul>
            )
          })()
        ) : (
          shownBlocks.map(({ event, elements: all, seals }) => {
            const elements = all.filter((e) => e.kind === kind)
            const locked = event.phase === 'archived'
            return (
              <section key={event.id} className="seal-event" aria-label={eventLabel(event)}>
                <header className="seal-event-head">
                  <h2>{eventLabel(event)}</h2>
                  <span className="badge">{plural(kind, elements.length)}</span>
                  {locked && <span className="badge warn-tone">Finalizada · solo lectura</span>}
                </header>
                {kind === 'base' ? (
                  // the seals of the bases are a set of up to 15 of the carrera: here they are loaded and edited; each base chooses its own inside the carrera
                  <CustomSealsManager eventId={event.id}
                    eventName={eventLabel(event)}
                    induction={`de ${event.code ?? (event.is_test ? 'prueba' : eventLabel(event))}`}
                    appSeals={usesMythology(event.id)}
                    bases={elements.map((e) => ({ id: e.ref, name: e.name, sealKey: e.sealKey }))}
                    seals={seals}
                    subthemes={all.filter((x) => x.kind === 'subtheme').map((x) => ({ key: x.ref, name: x.name }))}
                    locked={locked}
                    onChanged={p.onSealsChanged}
                  />
                ) : elements.length === 0 ? (
                  <p className="muted">Esta carrera no tiene {section.title.toLowerCase()} todavía.</p>
                ) : (
                  <ul className="seal-grid">{elements.map((e, i) => elementCard(event, e, seals, i))}</ul>
                )}
              </section>
            )
          })
        )
      )}
      {kind === 'base' && !p.loading && p.events.length > 0 && (
        <SealMore
          icon={MapPin}
          title="¿Qué base imprime cada sello?"
          text="Aquí solo se cargan y se editan los sellos. Qué sello usa cada base se elige dentro de la carrera, en su paso Bases."
          links={shownBlocks.filter((b) => b.event.phase !== 'archived').slice(0, 1).map((b) => [`/admin/carreras/${b.event.id}/bases`, `Ir a las Bases de ${eventLabel(b.event)}`] as [string, string])}
        />
      )}
      {modal}
    </>
  )
}

/** The card at the end of a section that says where its things are created, with a button to go there. */
function SealMore({ icon: Icon, title, text, links }: { icon: LucideIcon; title: string; text: string; links: [string, string][] }) {
  return (
    <aside className="card seal-more">
      <span className="seal-more-icon" aria-hidden="true"><Icon size={22} /></span>
      <div className="seal-more-text">
        <strong>{title}</strong>
        <small>{text}</small>
      </div>
      <div className="seal-more-links">
        {links.map(([to, label]) => (
          <Link key={to} to={to} className="btn-like">{label} <ArrowRight size={16} aria-hidden="true" /></Link>
        ))}
      </div>
    </aside>
  )
}
