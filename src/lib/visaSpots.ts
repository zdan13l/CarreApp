// Where the stamps of a visa page go: three rows of two on the bare paper, the right column a little lower than the left one. The same places on
// the screen and in the PDF, as fractions of the free area of the page; each stamp keeps its own tilt.
const SPOTS: [number, number][] = [[0.255, 0.165], [0.745, 0.19], [0.265, 0.49], [0.74, 0.515], [0.25, 0.81], [0.745, 0.835]]

/** How many stamps a page holds. */
export const STAMPS_PER_PAGE = SPOTS.length

/** The side of a stamp: this much of the width or of the height of the area, the smaller of the two. */
export const STAMP_OF_WIDTH = 0.47
export const STAMP_OF_HEIGHT = 0.32

export function spotOf(position: number): { x: number; y: number } {
  const [x, y] = SPOTS[position % SPOTS.length]
  return { x, y }
}
