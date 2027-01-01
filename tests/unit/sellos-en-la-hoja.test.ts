// The stamps of a visa page stand in three rows of two on the bare paper, every one on the page and none over another.
import { describe, expect, it } from 'vitest'
import { PER_PAGE } from '../../src/components/MemberPassport'
import { spotOf, STAMP_OF_HEIGHT, STAMP_OF_WIDTH, STAMPS_PER_PAGE } from '../../src/lib/visaSpots'

const spots = Array.from({ length: STAMPS_PER_PAGE }, (_, i) => spotOf(i))

describe('the stamps of a visa page', () => {
  it('fill a page with six', () => {
    expect([STAMPS_PER_PAGE, PER_PAGE]).toEqual([6, 6])
  })

  it('go in three rows of two, read left to right and top to bottom', () => {
    for (let i = 0; i < 6; i += 2) {
      expect(spots[i].x).toBeLessThan(0.5)
      expect(spots[i + 1].x).toBeGreaterThan(0.5)
      if (i) expect(spots[i].y).toBeGreaterThan(spots[i - 1].y)
    }
  })

  it('stay on the paper without covering each other', () => {
    for (const { x, y } of spots) {
      expect(x - STAMP_OF_WIDTH / 2).toBeGreaterThanOrEqual(0)
      expect(x + STAMP_OF_WIDTH / 2).toBeLessThanOrEqual(1)
      expect(y - STAMP_OF_HEIGHT / 2).toBeGreaterThanOrEqual(0)
      expect(y + STAMP_OF_HEIGHT / 2).toBeLessThanOrEqual(1)
    }
    for (let i = 0; i < 4; i++) expect(spots[i + 2].y - spots[i].y).toBeGreaterThanOrEqual(STAMP_OF_HEIGHT - 1e-9) // the rows just touch
    for (let i = 0; i < 6; i += 2) expect(spots[i + 1].x - spots[i].x).toBeGreaterThanOrEqual(STAMP_OF_WIDTH)
  })
})
