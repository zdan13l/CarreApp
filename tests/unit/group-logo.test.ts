// The logo of the group of careers that the passport draws on its cover and on its identity page: the seal of the insignia in the colour of the group.
import { describe, expect, it } from 'vitest'
import { groupLogoOf } from '../../src/lib/groupLogo'
import { isStampSeen, markStampsSeen } from '../../src/lib/stampSeen'
import type { Careers } from '../../src/lib/passportWords'

const careers: Careers = {
  groups: [
    { id: 'g1', name: 'Sistemas', badgeKey: 'sistemas' },
    { id: 'g2', name: 'Civiles', badgeKey: 'civil', badgeImage: 'https://x.test/civil.png' },
    { id: 'g3', name: 'Mecatrónica y más', color: '#123456', badgeKey: null },
  ],
  list: [
    { name: 'Sistemas', group_id: 'g1' },
    { name: 'Civil', group_id: 'g2' },
    { name: 'Mecatrónica', group_id: 'g3' },
  ],
}

describe('the logo of the group of a career', () => {
  it('is the drawing of its insignia in the colour of its group', () => {
    const logo = groupLogoOf('Ingeniería de Sistemas', careers)
    expect(logo).toMatchObject({ name: 'Sistemas', key: 'sistemas', image: null, colour: 'var(--tone-orange)' })
  })

  it('carries the picture the coordinator uploaded to the insignia', () => {
    expect(groupLogoOf('Ingeniería Civil', careers)).toMatchObject({ name: 'Civiles', image: 'https://x.test/civil.png', colour: 'var(--tone-blue)' })
  })

  it('keeps the colour the coordinator chose for the group', () => {
    expect(groupLogoOf('Mecatrónica', careers)).toMatchObject({ name: 'Mecatrónica y más', colour: '#123456' })
  })

  it('without the catalog still draws the drawing of the career, in the colour of its group', () => {
    expect(groupLogoOf('Ingeniería Industrial', undefined)).toMatchObject({ name: null, key: 'industrial', colour: 'var(--tone-yellow)' })
    expect(groupLogoOf('Algo que no existe', undefined)).toMatchObject({ name: null, key: undefined })
  })
})

describe('the stamps this phone has already shown', () => {
  it('remembers them, so a stamp is struck only the first time its page is opened', () => {
    const store = new Map<string, string>()
    const fake = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    Object.defineProperty(globalThis, 'window', { value: { localStorage: fake }, configurable: true })
    expect(isStampSeen('a')).toBe(false)
    markStampsSeen(['a', 'b'])
    expect(isStampSeen('a')).toBe(true)
    expect(isStampSeen('c')).toBe(false)
    markStampsSeen([])
    expect(isStampSeen('b')).toBe(true)
  })
})
