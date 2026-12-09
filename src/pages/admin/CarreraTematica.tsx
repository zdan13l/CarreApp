import InfoBox from '../../components/InfoBox'
import PageTitle from './PageTitle'
import type { SealKind } from '../../lib/eventSeals'
import SectionSeals from '../../components/SectionSeals'
import { Check, CircleAlert, CircleCheck, CircleDashed, Layers, Palette, Plus, Shapes, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { CultureSeal } from '../../components/Seals'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { confirmDialog } from '../../lib/dialog'
import { supabase } from '../../lib/supabase'
import type { Ornament } from '../../lib/themes'
import { errMsg, useAdmin } from './AdminContext'

export interface Sub { key: string; name: string; myth: string | null; ink: number; ornament: Ornament; sort_order: number }
export interface Group { id: string; name: string }
export interface Theme { key: string; name: string }

const ORNAMENTS: Ornament[] = ['plain', 'runes', 'meander', 'steps', 'clouds', 'lotus']
const slugKey = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20)

// The theme of THIS carrera and its subthemes. It was copied from a template when the carrera was created, so changing it here changes only this
// edition. Every group of careers takes one subtheme (a culture); each subtheme has its own seal (see "Sellos").
const SEAL_KINDS: SealKind[] = ['theme', 'subtheme']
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

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (e) {
      setError(errMsg(e))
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
  const renameTheme = (name: string) => supabase && name.trim() && name.trim() !== th.name && void run(() => must(supabase!.from('themes').update({ name: name.trim() }).eq('key', th.key), 'No se pudo renombrar la temática.'))
  const addSub = (form: HTMLFormElement) => {
    const f = new FormData(form)
    const name = String(f.get('name') ?? '').trim()
    const key = slugKey(name)
    if (!supabase || key.length < 2) return setError('El nombre necesita al menos 2 letras.')
    void run(async () => {
      await must(supabase!.from('theme_cultures').insert({ theme_key: th.key, key, name, myth: String(f.get('myth') ?? '').trim() || null, ink: Number(f.get('ink')), ornament: String(f.get('ornament')), emblem: 'Estrella', sort_order: subs.length + 1 }), 'No se pudo agregar la subtemática.')
      form.reset()
    })
  }
  const saveSub = (s: Sub, patch: Partial<Sub>) => supabase && void run(() => must(supabase!.from('theme_cultures').update(patch).eq('theme_key', th.key).eq('key', s.key), 'No se pudo guardar la subtemática.'))
  async function removeSub(s: Sub) {
    if (!supabase) return
    if (!(await confirmDialog({ title: `¿Quitar la subtemática ${s.name}?`, message: 'Los grupos de carreras que la tenían quedan sin subtemática en esta carrera. Su sello se quita en Sellos.', confirmLabel: 'Quitar subtemática', tone: 'danger', icon: 'trash' }))) return
    void run(() => must(supabase!.from('theme_cultures').delete().eq('theme_key', th.key).eq('key', s.key), 'No se pudo quitar la subtemática.'))
  }
  const assign = (g: Group, key: string) =>
    supabase && void run(async () => {
      if (!key) await must(supabase!.from('group_cultures').delete().eq('theme_key', th.key).eq('group_id', g.id), 'No se pudo cambiar la subtemática del grupo.')
      else await must(supabase!.from('group_cultures').upsert({ theme_key: th.key, group_id: g.id, culture_key: key }, { onConflict: 'theme_key,group_id' }), 'No se pudo cambiar la subtemática del grupo.')
    })

  return (
    <>
      <TematicaView
        theme={th}
        subs={subs}
        groups={groups}
        map={map}
        busy={busy}
        error={error}
        onRename={renameTheme}
        onAdd={addSub}
        onSave={saveSub}
        onRemove={(x) => void removeSub(x)}
        onAssign={assign}
      />
      <SectionSeals event={event} kinds={SEAL_KINDS} title="Sellos de la temática y las subtemáticas" />
    </>
  )
}

const INK_NAME = ['Azul', 'Rojo', 'Verde', 'Morado', 'Ámbar']
const ORNAMENT_NAME: Record<Ornament, string> = { plain: 'Liso', runes: 'Runas', meander: 'Greca', steps: 'Escalones', clouds: 'Nubes', lotus: 'Loto' }
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** What is missing for the theme to be complete: a subtheme for every group of careers, and not the same one twice. */
export function themeIssues(subs: Sub[], groups: Group[], map: Record<string, string>): string[] {
  const out: string[] = []
  if (subs.length === 0) out.push('Todavía no tiene subtemáticas: agrega una por cada grupo de carreras.')
  const without = groups.filter((g) => !map[g.id] || !subs.some((s) => s.key === map[g.id]))
  if (subs.length > 0 && without.length > 0) out.push(`${plural(without.length, 'grupo de carreras', 'grupos de carreras')} sin subtemática: ${without.map((g) => g.name).join(', ')}.`)
  const used = Object.values(map)
  const repeated = subs.filter((s) => used.filter((k) => k === s.key).length > 1)
  if (repeated.length > 0) out.push(`Comparten subtemática: ${repeated.map((s) => s.name).join(', ')}. Cada grupo debería tener la suya.`)
  const idle = subs.filter((s) => !used.includes(s.key))
  if (idle.length > 0 && subs.length > 0) out.push(`${plural(idle.length, 'subtemática no la usa', 'subtemáticas no las usa')} ningún grupo: ${idle.map((s) => s.name).join(', ')}.`)
  return out
}

// The theme of a carrera, drawn from its data: the summary at the top (name, counts and what is missing), the subthemes as cards (each says
// which groups of careers it dresses; the last card adds one) and the subtheme of each group of careers as a grid.
export function TematicaView({ theme, subs, groups, map, busy, error, onRename, onAdd, onSave, onRemove, onAssign }: {
  theme: Theme
  subs: Sub[]
  groups: Group[]
  map: Record<string, string>
  busy: boolean
  error: string | null
  onRename: (name: string) => void
  onAdd: (form: HTMLFormElement) => void
  onSave: (s: Sub, patch: Partial<Sub>) => void
  onRemove: (s: Sub) => void
  onAssign: (g: Group, key: string) => void
}) {
  const issues = themeIssues(subs, groups, map)
  const assigned = groups.filter((g) => map[g.id] && subs.some((s) => s.key === map[g.id])).length
  const usersOf = (key: string) => groups.filter((g) => map[g.id] === key)
  return (
    <>
      <PageTitle step={2}>Temática</PageTitle>
      <InfoBox icon={<Palette size={24} aria-hidden="true" />} title="¿Qué es la temática de una carrera?">
        <p>La temática es el universo que viste a esta carrera: con ella se ven la competencia, los sellos de las bases y el pasaporte de quienes participan.</p>
        <p>Se eligió al crear la carrera, y aquí la armas: una subtemática (una cultura) por cada grupo de carreras, cada una con su sello. Son solo de esta edición y no afectan a otras carreras.</p>
        <p>Cuando cada grupo de carreras tenga la suya, en Inductores pulsa «Sumar a los activos que faltan» para que cada persona reciba la de su carrera.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card theme-hero ${issues.length > 0 ? 'short' : 'full'}`} aria-label="La temática de esta carrera">
        <div className="theme-hero-name">
          <span className="theme-hero-kicker">Temática de esta carrera</span>
          <ThemeName key={theme.key} name={theme.name} busy={busy} onSave={onRename} />
        </div>
        <dl className="theme-hero-stats">
          <div><dt>Subtemáticas</dt><dd>{subs.length}</dd></div>
          <div><dt>Grupos de carreras</dt><dd>{groups.length}</dd></div>
          <div><dt>Con subtemática</dt><dd>{assigned}<small>/{groups.length}</small></dd></div>
        </dl>
        <div className="theme-hero-status" role="status">
          {issues.length === 0 ? (
            <p className="theme-ok"><CircleCheck size={18} aria-hidden="true" /> Completa: cada grupo de carreras tiene su propia subtemática.</p>
          ) : (
            <ul className="theme-issues">{issues.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}</ul>
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="tm-subs">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Shapes size={20} /></span>
          <h2 id="tm-subs">Subtemáticas</h2>
          <span className="badge">{subs.length}</span>
        </header>
        <ul className="sub-grid">
          {subs.map((s) => (
            <li key={`${theme.key}-${s.key}`}>
              <SubEditor theme={theme} s={s} users={usersOf(s.key)} busy={busy} onSave={onSave} onRemove={onRemove} />
            </li>
          ))}
          <li>
            <form className="card sub-card sub-add" onSubmit={(e) => { e.preventDefault(); onAdd(e.currentTarget) }}>
              <span className="sub-add-icon" aria-hidden="true"><Plus size={22} /></span>
              <strong>Nueva subtemática</strong>
              <input name="name" placeholder="Nombre" aria-label="Nombre de la subtemática nueva" maxLength={30} required />
              <input name="myth" placeholder="Una línea sobre ella" aria-label="Una línea sobre la subtemática nueva" maxLength={160} />
              <span className="sub-add-pair">
                <select name="ink" defaultValue="1" aria-label="Color">{INK_NAME.map((n, i) => <option key={n} value={i + 1}>Tinta {n.toLowerCase()}</option>)}</select>
                <select name="ornament" defaultValue="plain" aria-label="Borde">{ORNAMENTS.map((o) => <option key={o} value={o}>Borde: {ORNAMENT_NAME[o].toLowerCase()}</option>)}</select>
              </span>
              <button disabled={busy}><Plus size={18} aria-hidden="true" /> Agregar</button>
            </form>
          </li>
        </ul>
      </section>

      <section className="config-section" aria-labelledby="tm-groups">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Layers size={20} /></span>
          <h2 id="tm-groups">Subtemática de cada grupo de carreras</h2>
          <span className="badge">{assigned}/{groups.length}</span>
        </header>
        {groups.length === 0 ? (
          <p className="travel-legs-empty">No hay grupos de carreras: se crean en Administración global → Carreras y temáticas.</p>
        ) : (
          <ul className="group-sub-grid">
            {groups.map((g) => {
              const sub = subs.find((s) => s.key === map[g.id])
              return (
                <li key={g.id} className={`card group-sub${sub ? '' : ' empty'}`}>
                  <span className="group-sub-seal" aria-hidden="true">
                    {sub ? <CultureSeal culture={sub.key} theme={theme.key} top={sub.name.toUpperCase()} bottom={theme.name.toUpperCase().slice(0, 14)} size={52} tilt={0} /> : <CircleDashed size={30} />}
                  </span>
                  <span className="group-sub-text">
                    <strong>{g.name}</strong>
                    <select value={sub ? sub.key : ''} disabled={busy} onChange={(e) => onAssign(g, e.target.value)} aria-label={`Subtemática de ${g.name}`}>
                      <option value="">Sin subtemática</option>
                      {subs.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
                    </select>
                  </span>
                </li>
              )
            })}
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

function SubEditor({ theme, s, users, busy, onSave, onRemove }: { theme: Theme; s: Sub; users: Group[]; busy: boolean; onSave: (s: Sub, p: Partial<Sub>) => void; onRemove: (s: Sub) => void }) {
  const [name, setName] = useState(s.name)
  const [myth, setMyth] = useState(s.myth ?? '')
  const changed = name.trim() !== s.name || myth.trim() !== (s.myth ?? '')
  return (
    <div className="card sub-card">
      <div className="sub-card-head">
        <CultureSeal culture={s.key} theme={theme.key} top={s.name.toUpperCase()} bottom={theme.name.toUpperCase().slice(0, 14)} size={72} />
        <span className="sub-card-meta">
          <small>Tinta {(INK_NAME[s.ink - 1] ?? '').toLowerCase()} · borde {(ORNAMENT_NAME[s.ornament] ?? s.ornament).toLowerCase()}</small>
          {users.length > 0 ? (
            <span className="sub-users">{users.map((g) => <span key={g.id} className="chip">{g.name}</span>)}</span>
          ) : (
            <small className="sub-idle">Ningún grupo de carreras la usa</small>
          )}
        </span>
      </div>
      <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} aria-label={`Nombre de la subtemática ${s.name}`} />
      <input value={myth} maxLength={160} placeholder="Una línea sobre ella" onChange={(e) => setMyth(e.target.value)} aria-label={`Descripción de ${s.name}`} />
      <span className="sub-actions">
        <button type="button" className="ghost danger" disabled={busy} onClick={() => onRemove(s)} aria-label={`Quitar la subtemática ${s.name}`}><Trash2 size={17} aria-hidden="true" /> Quitar</button>
        <button type="button" disabled={busy || !changed || !name.trim()} onClick={() => onSave(s, { name: name.trim(), myth: myth.trim() || null })} aria-label={`Guardar ${s.name}`}><Check size={17} aria-hidden="true" /> Guardar</button>
      </span>
    </div>
  )
}
