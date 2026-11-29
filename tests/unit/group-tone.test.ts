// The colour of a group of careers follows its insignia, so renaming the group does not change it.
import { describe, expect, it } from 'vitest'
import { toneOf } from '../../src/lib/groupTone'

const groups = [
  { id: 'a', name: 'Tronicas' },
  { id: 'b', name: 'Sisthermosos' }, // «Sistemas» renamed
  { id: 'c', name: 'Indusplay' }, // «Industrial» renamed
  { id: 'd', name: 'Biosecz' },
  { id: 'e', name: 'Chillvil' },
  { id: 'f', name: 'Arquitectura' }, // a new one, no insignia
]
const keys: Record<string, string> = { a: 'tronicas', b: 'sistemas', c: 'industrial', d: 'biomec', e: 'civil' }
const keyOf = (id: string) => keys[id]

describe('the colour of each group', () => {
  it('stays when the group is renamed, because it comes from the insignia', () => {
    expect(groups.slice(0, 5).map((g) => toneOf(groups, g, keyOf).className)).toEqual(['tone-tronicas', 'tone-sistemas', 'tone-industrial', 'tone-biomec', 'tone-civil'])
  })
  it('without an insignia the name still works, and a new group takes an extra colour', () => {
    const plain = [{ id: 'x', name: 'Trónicas' }, { id: 'y', name: 'Arquitectura' }, { id: 'z', name: 'Diseño' }]
    expect(toneOf(plain, plain[0]).className).toBe('tone-tronicas')
    expect(toneOf(plain, plain[1]).style).toEqual({ '--accent': 'var(--tone-purple)' })
    expect(toneOf(plain, plain[2]).style).toEqual({ '--accent': 'var(--tone-teal)' })
  })
  it('renamed groups do not count as new ones when the extra colours are given out', () => {
    expect(toneOf(groups, groups[5], keyOf).style).toEqual({ '--accent': 'var(--tone-purple)' })
  })
})
