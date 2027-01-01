// The letter to your future self (migration 0076): written on the «Próxima parada» sheet, sealed until the next induction starts. The database
// decides when it opens and never gives its words before that; these are only the shapes and the words of the screen and the PDF.
export interface FutureLetter {
  opens_in: string // the code of the induction that opens it
  written_at: string
  opened: boolean
  message: string | null // null while it is sealed
}

export interface FutureLetters {
  next: string // where a letter written today opens
  letters: FutureLetter[]
}

/** The code that follows another one: 2710 → 2730 → 2810 (the same rule as the database). */
export function codeAfter(code: string): string {
  const year = Number(code.slice(0, 2))
  return Number(code.slice(2)) < 30 ? `${code.slice(0, 2)}30` : `${String((year + 1) % 100).padStart(2, '0')}10`
}

/** The induction the ticket announces: what the database says, or (before 0076) the one after the latest the person has. */
export function nextInduction(future: FutureLetters | null | undefined, terms: string[]): string {
  if (future?.next) return future.next
  const codes = terms.filter((t) => /^\d{4}$/.test(t)).sort()
  return codeAfter(codes[codes.length - 1] ?? '2710')
}

export const writtenOn = (at: string) => new Date(at).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
