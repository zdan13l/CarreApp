import { CircleAlert, CircleCheck, Feather } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import CommitteeLogo from '../../components/CommitteeLogo'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { COMMITTEES, committeeColour } from '../../lib/committees'
import { missingColumn } from '../../lib/passports'
import { supabase } from '../../lib/supabase'
import { errMsg, useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

export interface Words { welcome: string; committees: Record<string, string> } // the words of the passports of this induction

// The words the passports of THIS carrera print: the coordis to their inductors (the page of the induction) and one for each committee (its page).
export default function CarreraPasaporte() {
  useCatalogVersion()
  const { event } = useAdmin()
  const [words, setWords] = useState<Words | null>(null)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const termId = event?.term_id
  const load = useCallback(async () => {
    if (!supabase || !termId) return
    const t = await supabase.from('terms').select('welcome').eq('id', termId).maybeSingle()
    if (t.error) return missingColumn(t.error) ? setMissing(true) : setError('No se pudieron cargar las palabras.')
    const c = await supabase.from('term_committees').select('committee, message').eq('term_id', termId)
    if (c.error) return setError('No se pudieron cargar las palabras.')
    await loadCatalog()
    setWords({ welcome: (t.data?.welcome as string | null) ?? '', committees: Object.fromEntries((c.data ?? []).map((w) => [w.committee, w.message])) })
  }, [termId])
  useEffect(() => {
    void load()
  }, [load])

  async function save(next: Words) {
    if (!supabase || !termId) return
    setBusy(true)
    setSaved(false)
    setError(null)
    try {
      const a = await supabase.from('terms').update({ welcome: next.welcome || null }).eq('id', termId)
      if (a.error) throw new Error('No se pudieron guardar las palabras.')
      for (const c of COMMITTEES) {
        const message = next.committees[c.key] ?? ''
        const r = message
          ? await supabase.from('term_committees').upsert({ term_id: termId, committee: c.key, message }, { onConflict: 'term_id,committee' })
          : await supabase.from('term_committees').delete().eq('term_id', termId).eq('committee', c.key)
        if (r.error) throw new Error('No se pudieron guardar las palabras de un comité.')
      }
      await load()
      setSaved(true)
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  if (!event) return null
  if (!termId) return <p className="warn">Esta carrera todavía no tiene semestre (aplica la migración 0037).</p>
  return <CarreraPasaporteView eventName={event.name} words={words} missing={missing} busy={busy} saved={saved} error={error} onSave={(w) => void save(w)} />
}

export function CarreraPasaporteView({ eventName, words, missing = false, busy, saved = false, error = null, onSave }: {
  eventName: string
  words: Words | null // null: still loading (or the migration 0025 is missing)
  missing?: boolean
  busy: boolean
  saved?: boolean
  error?: string | null
  onSave: (words: Words) => void
}) {
  const total = COMMITTEES.length + 1
  const written = words ? [words.welcome, ...COMMITTEES.map((c) => words.committees[c.key] ?? '')].filter((w) => w.trim()).length : 0
  const noWelcome = Boolean(words) && !words!.welcome.trim()
  return (
    <>
      <PageTitle step={8}>Pasaporte</PageTitle>
      {error && <p className="error" role="alert">{error}</p>}
      {saved && <p className="ok-box" role="status">Las palabras quedaron guardadas.</p>}
      {missing ? (
        <p className="warn">Falta aplicar la migración <span className="mono">0025_passport_pages.sql</span>.</p>
      ) : !words ? (
        <p className="loading">Cargando…</p>
      ) : (
        <>
          <section className={`card step-hero ${noWelcome ? 'soft' : 'full'}`} aria-label="Las palabras de los pasaportes">
            <div className="step-hero-name">
              <span className="step-hero-kicker">Pasaporte de {eventName}</span>
              <strong className="step-hero-title">Las palabras de la inducción</strong>
            </div>
            <dl className="step-hero-stats">
              <div><dt>Palabras escritas</dt><dd>{written}<small>/{total}</small></dd></div>
            </dl>
            <div className="step-hero-status" role="status">
              {noWelcome ? (
                <ul className="step-issues"><li><CircleAlert size={17} aria-hidden="true" /> Faltan las palabras de los coordis para los pasaportes de esta inducción.</li></ul>
              ) : (
                <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Los coordis ya les escribieron a sus inductores.</p>
              )}
            </div>
          </section>
          <section className="card words-card">
            <WordsForm key={`${words.welcome.length}-${Object.values(words.committees).join('').length}`} words={words} busy={busy} onSave={onSave} />
          </section>
        </>
      )}
    </>
  )
}

/** The words of the coordis and of each committee: one card each, saved together. */
function WordsForm({ words, busy, onSave }: { words: Words; busy: boolean; onSave: (words: Words) => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    onSave({ welcome: String(data.get('welcome') ?? '').trim(), committees: Object.fromEntries(COMMITTEES.map((c) => [c.key, String(data.get(`c-${c.key}`) ?? '').trim()])) })
  }
  return (
    <form className="words-form" onSubmit={submit}>
      <p className="muted">Salen en la página de la inducción y en la de cada comité de todos los pasaportes. Máximo 700 letras cada una; las vacías no salen.</p>
      <ul className="words-grid">
        <li className="words-item coordis">
          <label>
            <span className="words-head"><Feather size={18} aria-hidden="true" /> Los coordis a sus inductores</span>
            <textarea name="welcome" rows={4} maxLength={700} defaultValue={words.welcome} />
          </label>
        </li>
        {COMMITTEES.map((c) => (
          <li key={c.key} className="words-item" style={{ ['--accent' as string]: committeeColour(c.key, c.ink, c.color) }}>
            <label>
              <span className="words-head"><CommitteeLogo committee={c.key} size={28} label="" /> Comité {c.name}</span>
              <textarea name={`c-${c.key}`} rows={4} maxLength={700} defaultValue={words.committees[c.key] ?? ''} />
            </label>
          </li>
        ))}
      </ul>
      <button type="submit" disabled={busy}>Guardar las palabras</button>
    </form>
  )
}
