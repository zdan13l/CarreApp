import { BellRing, CircleCheck, History, Send } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNow } from '../lib/alerts'
import { confirmDialog } from '../lib/dialog'
import { useAuth } from '../lib/auth'
import { serverNow } from '../lib/clock'
import { airportCode, flightCodes } from '../lib/flight'
import { timeAgo } from '../lib/geo'
import {
  audienceLabel, MAX_NOTICE_LENGTH, noticeStatus, NOTICE_RECENT_MS, pendingNotices, QUICK_MESSAGES, sendNotice, statusText, targetLabel,
  type NoticeKind, type NoticeNames, type NoticeRow, type NoticeTarget,
} from '../lib/notices'
import { useRealtimeReload } from '../lib/realtime'
import { supabase } from '../lib/supabase'
import SealModal from './SealModal'

interface Named {
  id: string
  name: string
}

const KINDS: { kind: NoticeKind; label: string; hint: string }[] = [
  { kind: 'all_bases', label: 'Todas las bases', hint: 'Los inductores de todas' },
  { kind: 'all_teams', label: 'Todos los grupos', hint: 'Los corredores de todos' },
  { kind: 'base', label: 'Una base', hint: 'Elige cuál' },
  { kind: 'team', label: 'Un grupo', hint: 'Elige cuál' },
]

// The window of the notice centre, drawn from its data: a new notice (who, a quick message or your own words) and the notices sent with how many
// people answered «Entendido». `onSend` returns the error to show or null; the window does not know about Supabase.
export function NoticePanel({ bases, teams, notices, acks, names, now, onSend, onClose, startTab = 'nuevo' }: {
  bases: Named[]
  teams: Named[]
  notices: NoticeRow[]
  acks: Map<string, number>
  names: NoticeNames
  now: number
  onSend: (target: NoticeTarget, message: string) => Promise<string | null>
  onClose: () => void
  startTab?: 'nuevo' | 'enviados'
}) {
  const [tab, setTab] = useState<'nuevo' | 'enviados'>(startTab)
  const [kind, setKind] = useState<NoticeKind>('all_bases')
  const [pick, setPick] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const codes = useMemo(() => flightCodes(teams), [teams])
  const target: NoticeTarget | null = kind === 'all_bases' || kind === 'all_teams' ? { kind } : pick ? { kind, id: pick } : null
  const waiting = notices.filter((n) => {
    const s = noticeStatus(n, acks)
    return s.recipients > 0 && !s.done && now - new Date(n.created_at).getTime() < NOTICE_RECENT_MS
  }).length

  async function send() {
    if (!target || !message.trim()) return
    // a notice to everybody reaches every phone of the carrera at once and cannot be taken back: ask first, saying how many people it is
    if (target.kind === 'all_teams' || target.kind === 'all_bases') {
      const everyone = target.kind === 'all_teams' ? `los corredores de los ${teams.length} grupos` : `los inductores de las ${bases.length} bases`
      const ok = await confirmDialog({ title: target.kind === 'all_teams' ? '¿Avisar a todos los grupos?' : '¿Avisar a todas las bases?', message: `Le suena el teléfono a ${everyone}: «${message.trim()}»`, confirmLabel: 'Enviar a todos', icon: 'bell' })
      if (!ok) return
    }
    setBusy(true)
    setError(null)
    const err = await onSend(target, message)
    setBusy(false)
    if (err) return setError(err)
    setMessage('')
    setTab('enviados')
  }

  return (
    <SealModal className="pc-window notice-window" eyebrow="En carrera" title="Avisos" subtitle="Habla con las bases y los grupos al momento" closeLabel="Cerrar" onClose={onClose}>
      <div className="pc-editor">
        <div className="pc-tabs two" role="tablist" aria-label="Avisos">
          <button type="button" role="tab" aria-selected={tab === 'nuevo'} className={`ghost pc-tab${tab === 'nuevo' ? ' on' : ''}`} onClick={() => setTab('nuevo')}>
            <Send size={18} aria-hidden="true" /> Nuevo aviso
          </button>
          <button type="button" role="tab" aria-selected={tab === 'enviados'} className={`ghost pc-tab${tab === 'enviados' ? ' on' : ''}`} onClick={() => setTab('enviados')}>
            <History size={18} aria-hidden="true" /> Enviados{waiting > 0 && <b className="notice-count">{waiting}</b>}
          </button>
        </div>

        {tab === 'nuevo' && (
          <div className="pc-panel notice-form" role="tabpanel">
            <fieldset className="notice-who">
              <legend>¿A quién?</legend>
              <div className="notice-kinds">
                {KINDS.map((k) => (
                  <button key={k.kind} type="button" className={`ghost notice-kind${kind === k.kind ? ' on' : ''}`} aria-pressed={kind === k.kind} onClick={() => { setKind(k.kind); setPick(null) }}>
                    <strong>{k.label}</strong>
                    <small>{k.kind === 'all_bases' ? `${bases.length} bases` : k.kind === 'all_teams' ? `${teams.length} grupos` : k.hint}</small>
                  </button>
                ))}
              </div>
              {kind === 'base' && (
                <div className="notice-picks" role="group" aria-label="Elige la base">
                  {bases.map((b) => (
                    <button key={b.id} type="button" className={`chip-btn${pick === b.id ? ' active' : ''}`} aria-pressed={pick === b.id} onClick={() => setPick(b.id)}>
                      <span className="mono">{airportCode(b.name)}</span> {b.name}
                    </button>
                  ))}
                </div>
              )}
              {kind === 'team' && (
                <div className="notice-picks" role="group" aria-label="Elige el grupo">
                  {teams.map((t) => (
                    <button key={t.id} type="button" className={`chip-btn${pick === t.id ? ' active' : ''}`} aria-pressed={pick === t.id} onClick={() => setPick(t.id)}>
                      <span className="mono">{(codes.get(t.id) ?? '').replace(/^\D+/, '')}</span> {t.name}
                    </button>
                  ))}
                </div>
              )}
            </fieldset>

            <div className="notice-quick" role="group" aria-label="Mensajes rápidos">
              <span className="notice-label">Mensajes rápidos</span>
              {QUICK_MESSAGES[kind].map((q) => (
                <button key={q} type="button" className={`chip-btn${message === q ? ' active' : ''}`} onClick={() => setMessage(q)}>{q}</button>
              ))}
            </div>

            <label className="notice-text">
              <span className="notice-label">El aviso</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={MAX_NOTICE_LENGTH} placeholder="Escribe el aviso o elige uno rápido" />
              <small className="muted">{message.length}/{MAX_NOTICE_LENGTH} · le suena el teléfono y le llega como notificación</small>
            </label>

            {error && <p className="error" role="alert">{error}</p>}
            <button type="button" className="notice-send" disabled={busy || !target || !message.trim()} onClick={() => void send()}>
              <BellRing size={18} aria-hidden="true" /> {busy ? 'Enviando…' : target ? `Enviar a ${targetLabel(target, names)}` : 'Elige a quién enviarlo'}
            </button>
          </div>
        )}

        {tab === 'enviados' && (
          <div className="pc-panel" role="tabpanel">
            {notices.length === 0 ? (
              <p className="muted">Todavía no hay avisos en las últimas 3 horas.</p>
            ) : (
              <ul className="notice-list">
                {notices.map((n) => {
                  const s = noticeStatus(n, acks)
                  return (
                    <li key={n.id} className={`notice-item${s.recipients > 0 && !s.done ? ' waiting' : ''}`}>
                      <p className="notice-msg">{n.message}</p>
                      <p className="notice-meta">
                        <span className="chip">{audienceLabel(n, names)}</span>
                        <small>{timeAgo(n.created_at)}</small>
                      </p>
                      <p className={`notice-read${s.done ? ' done' : ''}`}>
                        {s.done && <CircleCheck size={16} aria-hidden="true" />}
                        <span>{statusText(s)}</span>
                      </p>
                      {s.recipients > 1 && <progress className="notice-bar" value={s.read} max={s.recipients} aria-label={statusText(s)} />}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </SealModal>
  )
}

const SINCE_MS = 3 * 60 * 60 * 1000

/** The bell of the coordinator: always at hand while the carrera runs. It loads the notices, shows how many still wait for «Entendido» and opens the window. */
export default function NoticeCenter({ eventId }: { eventId: string }) {
  const { profile } = useAuth()
  const [open, setOpen] = useState(false)
  const [notices, setNotices] = useState<NoticeRow[]>([])
  const [acks, setAcks] = useState<Map<string, number>>(new Map())
  const [bases, setBases] = useState<Named[]>([])
  const [teams, setTeams] = useState<Named[]>([])
  const [matchBase, setMatchBase] = useState<Map<string, string>>(new Map())
  const now = useNow(15000)

  const load = useCallback(async () => {
    if (!supabase) return
    const since = new Date(serverNow() - SINCE_MS).toISOString()
    const [a, b, t, m] = await Promise.all([
      supabase.from('alerts').select('*').eq('event_id', eventId).gte('created_at', since).order('created_at', { ascending: false }).limit(40),
      supabase.from('bases').select('id, name').eq('event_id', eventId).order('sort_order'),
      supabase.from('teams').select('id, name').eq('event_id', eventId).order('sort_order'),
      supabase.from('matches').select('id, base_id').eq('event_id', eventId),
    ])
    const rows = (a.data ?? []) as NoticeRow[]
    setNotices(rows)
    setBases(b.data ?? [])
    setTeams(t.data ?? [])
    setMatchBase(new Map((m.data ?? []).map((x) => [x.id, x.base_id])))
    if (rows.length === 0) return setAcks(new Map())
    const { data: got } = await supabase.from('alert_acks').select('alert_id').in('alert_id', rows.map((r) => r.id)) // (before 0069 there is no table: nobody has answered)
    const counts = new Map<string, number>()
    for (const r of got ?? []) counts.set(r.alert_id, (counts.get(r.alert_id) ?? 0) + 1)
    setAcks(counts)
  }, [eventId])

  useEffect(() => {
    void load()
  }, [load])
  useRealtimeReload(['alerts', 'alert_acks'], load)

  const names = useMemo<NoticeNames>(() => ({ bases: new Map(bases.map((b) => [b.id, b.name])), teams: new Map(teams.map((t) => [t.id, t.name])), matchBase }), [bases, teams, matchBase])
  const waiting = pendingNotices(notices, acks, profile?.id ?? null, now).length

  return (
    <>
      <button type="button" className={`notice-fab${waiting > 0 ? ' waiting' : ''}`} aria-haspopup="dialog" onClick={() => setOpen(true)} aria-label={waiting > 0 ? `Avisos: ${waiting} sin confirmar` : 'Avisos'}>
        <BellRing size={22} aria-hidden="true" />
        <span className="notice-fab-text">Avisos</span>
        {waiting > 0 && <b className="notice-count" aria-hidden="true">{waiting}</b>}
      </button>
      {open && (
        <NoticePanel
          bases={bases}
          teams={teams}
          notices={notices}
          acks={acks}
          names={names}
          now={now}
          onSend={async (target, message) => {
            const err = await sendNotice(eventId, target, message)
            if (!err) await load()
            return err
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
