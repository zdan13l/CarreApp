import { describe, expect, it } from 'vitest'
import { audienceLabel, noticeStatus, NOTICE_RECENT_MS, pendingNotices, QUICK_MESSAGES, statusText, targetLabel, type NoticeNames, type NoticeRow } from '../../src/lib/notices'

const names: NoticeNames = {
  bases: new Map([['b1', 'Atrio'], ['b2', 'Biblioteca']]),
  teams: new Map([['t1', 'Vikingos']]),
  matchBase: new Map([['m1', 'b2']]),
}
const NOW = Date.parse('2026-12-11T15:00:00Z')
const row = (over: Partial<NoticeRow>): NoticeRow => ({ id: 'n', match_id: null, message: 'x', created_at: new Date(NOW - 60000).toISOString(), created_by: 'me', audience: 'all_bases', recipients: 4, ...over })

describe('notice centre: words and counts', () => {
  it('says who a notice went to, for every kind', () => {
    expect(audienceLabel(row({ audience: 'all_bases' }), names)).toBe('Todas las bases')
    expect(audienceLabel(row({ audience: 'all_teams' }), names)).toBe('Todos los grupos')
    expect(audienceLabel(row({ audience: 'base', base_id: 'b1' }), names)).toBe('Base Atrio')
    expect(audienceLabel(row({ audience: 'team', team_id: 't1' }), names)).toBe('Grupo Vikingos')
    // the notices of a cruce, from before 0069 or sent from the Radar / the bases
    expect(audienceLabel(row({ audience: undefined, match_id: 'm1', target: 'groups' }), names)).toBe('Grupos de Biblioteca')
    expect(audienceLabel(row({ audience: 'match', match_id: 'm1', target: 'groups', team_id: 't1' }), names)).toBe('Grupo Vikingos')
    expect(audienceLabel(row({ audience: 'match', match_id: 'm1', target: 'base' }), names)).toBe('Base Biblioteca')
  })

  it('names the target of the button that sends', () => {
    expect(targetLabel({ kind: 'all_bases' }, names)).toBe('todas las bases')
    expect(targetLabel({ kind: 'base', id: 'b1' }, names)).toBe('la base Atrio')
    expect(targetLabel({ kind: 'team', id: 't1' }, names)).toBe('el grupo Vikingos')
  })

  it('counts who answered «Entendido»', () => {
    const n = row({ id: 'a' })
    expect(statusText(noticeStatus(n, new Map()))).toBe('Nadie ha confirmado (4)')
    expect(statusText(noticeStatus(n, new Map([['a', 3]])))).toBe('3 de 4 entendieron')
    expect(noticeStatus(n, new Map([['a', 4]])).done).toBe(true)
    expect(statusText(noticeStatus(n, new Map([['a', 4]])))).toBe('Todos entendieron')
    expect(statusText(noticeStatus(row({ recipients: 1 }), new Map([['n', 1]])))).toBe('Entendió')
    expect(statusText(noticeStatus(row({ recipients: 0 }), new Map()))).toMatch(/No llegó a nadie/)
  })

  it('the bell only counts MY recent notices that still wait for somebody', () => {
    const rows = [
      row({ id: 'wait' }),
      row({ id: 'done', recipients: 2 }),
      row({ id: 'old', created_at: new Date(NOW - NOTICE_RECENT_MS - 1000).toISOString() }),
      row({ id: 'other', created_by: 'someone else' }),
      row({ id: 'nobody', recipients: 0 }),
    ]
    const acks = new Map([['done', 2]])
    expect(pendingNotices(rows, acks, 'me', NOW).map((n) => n.id)).toEqual(['wait'])
  })

  it('has quick messages for every audience, short enough to send', () => {
    for (const list of Object.values(QUICK_MESSAGES)) {
      expect(list.length).toBeGreaterThan(2)
      for (const m of list) expect(m.length).toBeLessThanOrEqual(200)
    }
  })
})
