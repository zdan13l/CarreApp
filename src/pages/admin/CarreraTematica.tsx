import { CircleAlert, CircleCheck, Layers, Palette, Pencil, Shapes, Stamp as StampIcon, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import AddBox from '../../components/AddBox'
import ChoicePicker from '../../components/ChoicePicker'
import ElementSeal, { sealNote } from '../../components/ElementSeal'
import InfoBox from '../../components/InfoBox'
import SealModal from '../../components/SealModal'
import { SubthemeSeal } from '../../components/Seals'
import StepGaps from '../../components/StepGaps'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { confirmDialog } from '../../lib/dialog'
import { sealOverride, usesMythology } from '../../lib/eventSealStore'
import { gap, type Gap } from '../../lib/gaps'
import { workshopLink, type SealElement } from '../../lib/sealElements'
import { supabase } from '../../lib/supabase'
import type { Ornament } from '../../lib/themes'
import { errMsg, useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

export interface Sub { key: string; name: string; myth: string | null; ink: number; ornament: Ornament; sort_order: number }
export interface Group { id: string; name: string }
export interface Theme { key: string; name: string }

const slugKey = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20)

// The theme of THIS carrera and its subthemes. It was copied from a template when the carrera was created, so changing it here changes only this
// edition. Every group of careers takes one subtheme (a culture); each subtheme has its own seal, made in the workshop and shown here on its card.
export default function CarreraTematica() {
  useCatalogVersion()
  const { event } = useAdmin()
  const [theme, setTheme] = useState<Theme | null>(null)
  const [subs, setSubs] = useState<Sub[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [map, setMap] = useState<Record<string, string>>({}) // career group id -> subtheme key
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)

  const termId = event?.term_id
  const load = useCallback(async () => {
    if (!supabase || !termId) return
    const th = await supabase.from('themes').select('key, name').eq('term_id', termId).maybeSingle()
    if (th.error) return setMissing(true)
    setTheme((th.data as Theme | null) ?? null)
    if (!th.data) return
    const [cu, gr, gc] = await Promise.all([
      supabase.from('theme_cultures').select('key, name, myth, ink, ornament, sort_order').eq('theme_key', th.data.key).order('sort_order'),
      supabase.from('career_groups').select('id, name').order('sort_order'),
      supabase.from('group_cultures').select('group_id, culture_key').eq('theme_key', th.data.key),
    ])
    setSubs((cu.data ?? []) as Sub[])
    setGroups((gr.data ?? []) as Group[])
    setMap(Object.fromEntries((gc.data ?? []).map((x) => [x.group_id as string, x.culture_key as string])))
    await loadCatalog()
  }, [termId])
  useEffect(() => {
    void load()
  }, [load])

  /** Does one change and reloads; answers with the message when it could not, or null. */
  async function run(action: () => Promise<void>): Promise<string | null> {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
      return null
    } catch (e) {
      return errMsg(e)
    } finally {
      setBusy(false)
    }
  }
  const must = async (p: PromiseLike<{ error: { message: string } | null }>, msg: string) => {
    const { error: err } = await p
    if (err) throw new Error(/duplicate|unique/i.test(err.message) ? 'Ya existe uno con ese nombre.' : msg)
  }

  if (!event) return null
  if (missing) return <><PageTitle step={2}>Temática</PageTitle><p className="warn">Falta aplicar la migración 0037 (temática propia de cada carrera).</p></>
  if (!termId || !theme) return <><PageTitle step={2}>Temática</PageTitle><p className="warn">Esta carrera no tiene temática propia todavía. Las carreras nuevas la reciben al crearse.</p></>

  const th = theme
  const renameTheme = (name: string) => supabase && name.trim() && name.trim() !== th.name && void run(() => must(supabase!.from('themes').update({ name: name.trim() }).eq('key', th.key), 'No se pudo renombrar la temática.')).then(setError)
  const addSub = async (name: string) => {
    const key = slugKey(name)
    if (!supabase) return false
    if (key.length < 2) {
      setError('El nombre necesita al menos 2 letras.')
      return false
    }
    const failed = await run(() => must(supabase!.from('theme_cultures').insert({ theme_key: th.key, key, name: name.trim(), myth: null, ink: freeInk(subs), ornament: 'plain', emblem: 'Estrella', sort_order: subs.length + 1 }), 'No se pudo agregar la subtemática.'))
    setError(failed)
    return !failed
  }
  const saveSub = async (x: Sub, patch: Partial<Sub>) => (supabase ? run(() => must(supabase!.from('theme_cultures').update(patch).eq('theme_key', th.key).eq('key', x.key), 'No se pudo guardar la subtemática.')) : null)
  async function removeSub(x: Sub) {
    if (!supabase) return null
    if (!(await confirmDialog({ title: `¿Quitar la subtemática ${x.name}?`, message: 'Los grupos de carreras que la tenían quedan sin subtemática en esta carrera. Su sello se quita en Sellos.', confirmLabel: 'Quitar subtemática', tone: 'danger', icon: 'trash' }))) return null
    return run(() => must(supabase!.from('theme_cultures').delete().eq('theme_key', th.key).eq('key', x.key), 'No se pudo quitar la subtemática.'))
  }
  const assign = (g: Group, key: string) =>
    supabase && void run(async () => {
      if (!key) await must(supabase!.from('group_cultures').delete().eq('theme_key', th.key).eq('group_id', g.id), 'No se pudo cambiar la subtemática del grupo.')
      else await must(supabase!.from('group_cultures').upsert({ theme_key: th.key, group_id: g.id, culture_key: key }, { onConflict: 'theme_key,group_id' }), 'No se pudo cambiar la subtemática del grupo.')
    }).then(setError)

  return (
    <TematicaView
      eventId={event.id}
      theme={th}
      subs={subs}
      groups={groups}
      map={map}
      busy={busy}
      error={error}
      onRename={renameTheme}
      onAdd={addSub}
      onSave={saveSub}
      onRemove={removeSub}
      onAssign={assign}
    />
  )
}

const INK_NAME = ['Azul', 'Rojo', 'Verde', 'Morado', 'Ámbar']
/** The colour a new subtheme takes: the one fewest of the others have. */
export const freeInk = (subs: Sub[]) => [1, 2, 3, 4, 5].sort((a, b) => subs.filter((x) => x.ink === a).length - subs.filter((x) => x.ink === b).length)[0]
const inkStyle = (ink: number) => ({ '--culture-ink': `var(--ink-${ink})`, '--accent': `var(--ink-${ink})` }) as CSSProperties

/** What is missing for the theme to be complete: a subtheme for every group of careers, and not the same one twice. */
export function themeIssues(subs: Sub[], groups: Group[], map: Record<string, string>): Gap[] {
  const out: Gap[] = []
  if (subs.length === 0) out.push({ label: 'Todavía no tiene subtemáticas', hint: 'agrega una por cada grupo de carreras' })
  const without = groups.filter((g) => !map[g.id] || !subs.some((s) => s.key === map[g.id]))
  if (subs.length > 0 && without.length > 0) out.push(gap(without.length, 'grupo de carreras sin subtemática', 'grupos de carreras sin subtemática', { names: without.map((g) => g.name) }))
  const used = Object.values(map)
  const repeated = subs.filter((s) => used.filter((k) => k === s.key).length > 1)
  if (repeated.length > 0) out.push(gap(repeated.length, 'subtemática compartida', 'subtemáticas compartidas', { names: repeated.map((s) => s.name), hint: 'cada grupo debería tener la suya' }))
  const idle = subs.filter((s) => !used.includes(s.key))
  if (idle.length > 0 && subs.length > 0) out.push(gap(idle.length, 'subtemática que ningún grupo usa', 'subtemáticas que ningún grupo usa', { names: idle.map((s) => s.name) }))
  return out
}

// The theme of a carrera, drawn from its data: the summary at the top (its seal, its name, counts and what is missing), the box to add a
// subtheme and one card per subtheme (its seal and which groups of careers it dresses; edited in a window), and the subtheme of each group of
// careers, chosen with its seal in sight. Seals are made in the workshop: here they are only shown.
export function TematicaView({ eventId, theme, subs, groups, map, busy, error, onRename, onAdd, onSave, onRemove, onAssign }: {
  eventId: string
  theme: Theme
  subs: Sub[]
  groups: Group[]
  map: Record<string, string>
  busy: boolean
  error: string | null
  onRename: (name: string) => void
  onAdd: (name: string) => Promise<boolean>
  onSave: (s: Sub, patch: Partial<Sub>) => Promise<string | null>
  onRemove: (s: Sub) => Promise<string | null>
  onAssign: (g: Group, key: string) => void
}) {
  const issues = themeIssues(subs, groups, map)
  const assigned = groups.filter((g) => map[g.id] && subs.some((s) => s.key === map[g.id])).length
  const usersOf = (key: string) => groups.filter((g) => map[g.id] === key)
  const mythology = usesMythology(eventId)
  const themeElement: SealElement = { kind: 'theme', ref: theme.key, name: theme.name, template: mythology ? 'mitologias' : null }
  const themeSeal = sealOverride(eventId, 'theme', theme.key)
  return (
    <>
      <PageTitle step={2}>Temática</PageTitle>
      <InfoBox icon={<Palette size={24} aria-hidden="true" />} title="¿Qué es la temática de una carrera?">
        <p>La temática es el universo que viste a esta carrera: con ella se ven la competencia, los sellos de las bases y el pasaporte de quienes participan.</p>
        <p>Se eligió al crear la carrera, y aquí la armas: una subtemática (una cultura) por cada grupo de carreras, cada una con su sello. Son solo de esta edición y no afectan a otras carreras.</p>
        <p>Cuando cada grupo de carreras tenga la suya, en Inductores pulsa «Sumar a los activos que faltan» para que cada persona reciba la de su carrera.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${issues.length > 0 ? 'soft' : 'full'}`} aria-label="La temática de esta carrera">
        <div className="tm-hero">
          <Link className="tm-hero-seal" to={workshopLink('theme', eventId, theme.key)} aria-label="Cambiar el sello de la temática en el taller" title="Cambiar el sello en el taller">
            <ElementSeal element={themeElement} seal={themeSeal} size={84} />
          </Link>
          <div className="step-hero-name">
            <span className="step-hero-kicker">Temática de esta carrera</span>
            <ThemeName key={theme.key} name={theme.name} busy={busy} onSave={onRename} />
            {sealNote(themeElement, themeSeal, mythology) && <small className="muted">Su sello: {sealNote(themeElement, themeSeal, mythology)}</small>}
          </div>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Subtemáticas</dt><dd>{subs.length}</dd></div>
          <div><dt>Grupos de carreras</dt><dd>{groups.length}</dd></div>
          <div><dt>Con subtemática</dt><dd>{assigned}<small>/{groups.length}</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {issues.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completa: cada grupo de carreras tiene su propia subtemática.</p>
          ) : (
            <StepGaps gaps={issues} />
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="tm-subs">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Shapes size={20} /></span>
          <h2 id="tm-subs">Subtemáticas</h2>
          <span className="badge">{subs.length}</span>
        </header>
        <NewSub busy={busy} onAdd={onAdd} />
        <ul className="sub-grid">
          {subs.map((s) => (
            <SubCard key={`${theme.key}-${s.key}`} eventId={eventId} theme={theme} s={s} users={usersOf(s.key)} mythology={mythology} busy={busy} onSave={onSave} onRemove={onRemove} />
          ))}
        </ul>
      </section>

      <section className="config-section" aria-labelledby="tm-groups">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Layers size={20} /></span>
          <h2 id="tm-groups">Qué le toca a cada grupo de carreras</h2>
          <span className="badge">{assigned}/{groups.length}</span>
        </header>
        {groups.length === 0 ? (
          <p className="travel-legs-empty">No hay grupos de carreras: se crean en Administración global → Carreras y temáticas.</p>
        ) : (
          <ul className="group-sub-grid">
            {groups.map((g) => (
              <li key={g.id}>
                <ChoicePicker
                  label={g.name}
                  eyebrow={`Temática ${theme.name}`}
                  title="Su subtemática"
                  value={subs.some((x) => x.key === map[g.id]) ? map[g.id] : ''}
                  empty="Elegir subtemática"
                  clearable
                  clearLabel="Dejarlo sin subtemática"
                  disabled={busy || subs.length === 0}
                  choices={subs.map((x) => {
                    const others = usersOf(x.key).filter((o) => o.id !== g.id)
                    return { id: x.key, name: x.name, note: others.length ? `La usa ${others.map((o) => o.name).join(', ')}` : 'Libre', art: <SubSeal theme={theme} s={x} size={52} /> }
                  })}
                  onPick={(key) => onAssign(g, key)}
                />
              </li>
            ))}
          </ul>
        )}
        <p className="muted config-note">Los grupos y sus carreras se administran en Administración global → Carreras y temáticas.</p>
      </section>
    </>
  )
}

function ThemeName({ name, busy, onSave }: { name: string; busy: boolean; onSave: (n: string) => void }) {
  const [v, setV] = useState(name)
  return (
    <div className="inline-edit">
      <input value={v} maxLength={40} onChange={(e) => setV(e.target.value)} aria-label="Nombre de la temática" />
      {v.trim() !== name && <button type="button" disabled={busy} onClick={() => onSave(v)}>Guardar</button>}
    </div>
  )
}

/** The seal of a subtheme, in the colour its pages have in the passport. */
function SubSeal({ theme, s, size }: { theme: Theme; s: Sub; size: number }) {
  return (
    <span className="sub-seal" style={inkStyle(s.ink)} aria-hidden="true">
      <SubthemeSeal culture={s.key} theme={theme.key} top={s.name.toUpperCase()} bottom={theme.name.toUpperCase().slice(0, 14)} size={size} tilt={0} />
    </span>
  )
}

function NewSub({ busy, onAdd }: { busy: boolean; onAdd: (name: string) => Promise<boolean> }) {
  const [name, setName] = useState('')
  const add = async () => {
    if (await onAdd(name)) setName('')
  }
  return (
    <AddBox title="Nueva subtemática" note="Su color, su descripción y su sello se le ponen después." action={busy ? 'Guardando…' : 'Agregar subtemática'} disabled={busy || !name.trim()} onSubmit={() => void add()}>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Nombre de la subtemática" aria-label="Nombre de la subtemática nueva" disabled={busy} />
    </AddBox>
  )
}

function SubCard({ eventId, theme, s, users, mythology, busy, onSave, onRemove }: {
  eventId: string
  theme: Theme
  s: Sub
  users: Group[]
  mythology: boolean
  busy: boolean
  onSave: (s: Sub, p: Partial<Sub>) => Promise<string | null>
  onRemove: (s: Sub) => Promise<string | null>
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(s.name)
  const [myth, setMyth] = useState(s.myth ?? '')
  const [ink, setInk] = useState(s.ink)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dirty = name.trim() !== s.name || myth.trim() !== (s.myth ?? '') || ink !== s.ink
  const note = sealNote({ kind: 'subtheme', ref: s.key, name: s.name, theme: theme.key }, sealOverride(eventId, 'subtheme', s.key), mythology)
  const used = users.length ? `La usa ${users.map((g) => g.name).join(', ')}` : 'Ningún grupo de carreras la usa'

  const edit = () => {
    setName(s.name)
    setMyth(s.myth ?? '')
    setInk(s.ink)
    setSaved(false)
    setError(null)
    setOpen(true)
  }
  const close = async () => {
    if (dirty && !(await confirmDialog({ title: '¿Cerrar sin guardar?', message: 'Se pierden los cambios de la subtemática.', confirmLabel: 'Cerrar sin guardar', tone: 'danger' }))) return
    setOpen(false)
  }
  const save = async () => {
    const failed = await onSave(s, { name: name.trim(), myth: myth.trim() || null, ink })
    setError(failed)
    setSaved(!failed)
  }

  return (
    <li className="card sub-card" style={inkStyle(s.ink)}>
      <header className="pc-head">
        <h3>{s.name}</h3>
        {users.length ? <CircleCheck size={20} className="is-ok" aria-hidden="true" /> : <CircleAlert size={20} className="is-warn" aria-hidden="true" />}
      </header>
      <button type="button" className="ghost sub-stage" onClick={edit} aria-haspopup="dialog" aria-label={`Abrir la subtemática ${s.name}`}>
        <SubSeal theme={theme} s={s} size={112} />
      </button>
      <p className={`sub-myth${s.myth ? '' : ' none'}`}>{s.myth || 'Sin descripción'}</p>
      {users.length > 0 ? (
        <span className="sub-users">{users.map((g) => <span key={g.id} className="chip">{g.name}</span>)}</span>
      ) : (
        <p className="sub-idle">{used}</p>
      )}
      {note && <p className="sub-idle">Sello: {note}</p>}
      <button type="button" className="ghost pc-edit" aria-haspopup="dialog" onClick={edit}><Pencil size={16} aria-hidden="true" /> Editar subtemática</button>

      {open && (
        <SealModal eyebrow={`Temática ${theme.name}`} title={s.name} subtitle={used} accent={`var(--ink-${ink})`} closeLabel="Cerrar" onClose={() => void close()}>
          <div className="pc-editor">
            <div className="sub-editor">
              <div className="sub-editor-seal">
                <SubSeal theme={theme} s={{ ...s, name: name.trim() || s.name, ink }} size={140} />
                <Link className="btn-like" to={workshopLink('subtheme', eventId, s.key)}><StampIcon size={16} aria-hidden="true" /> Cambiar el sello en el taller</Link>
              </div>
              <div className="form">
                <label>
                  Nombre
                  <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
                </label>
                <label>
                  Una línea sobre ella
                  <textarea rows={3} value={myth} maxLength={160} onChange={(e) => setMyth(e.target.value)} placeholder="Lo que lee quien le toca, en su pasaporte" />
                </label>
                <fieldset className="sub-inks">
                  <legend>Color de sus páginas en el pasaporte</legend>
                  {INK_NAME.map((n, i) => (
                    <button key={n} type="button" className={`ghost sub-ink${ink === i + 1 ? ' on' : ''}`} style={inkStyle(i + 1)} aria-pressed={ink === i + 1} onClick={() => setInk(i + 1)}>
                      <i aria-hidden="true" />
                      {n}
                    </button>
                  ))}
                </fieldset>
              </div>
            </div>
            {error && <p className="error pc-error" role="alert">{error}</p>}
            <div className="seal-actions pc-actions">
              <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={() => void onRemove(s).then(setError)} aria-label={`Quitar la subtemática ${s.name}`}>
                <Trash2 size={18} aria-hidden="true" /> Quitar
              </button>
              {saved && !dirty && <span className="ok-text" role="status">Guardado.</span>}
              <button type="button" className="seal-save" disabled={busy || !dirty || !name.trim()} onClick={() => void save()}>Guardar subtemática</button>
            </div>
          </div>
        </SealModal>
      )}
    </li>
  )
}
