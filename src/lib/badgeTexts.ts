// The text the coordinator wrote for each insignia (migration 0073, `badges.passport_text`), by the key of the insignia: the five groups of careers the
// app was made with and the general one. It is read into this module at sign-in (loadCatalog), like the pictures, so the passport can show it wherever
// the insignia is drawn. An insignia without text keeps the one the app brings (`lib/insigniaTexts.ts`).
let texts: Record<string, string> = {}

export function setBadgeTexts(rows: { key: string; passport_text?: string | null }[]) {
  const next: Record<string, string> = {}
  for (const r of rows) {
    const text = r.passport_text?.trim()
    if (text) next[r.key] = text
  }
  texts = next
}

/** The text written for the insignia with this key, or null: it keeps the one of the app. */
export const badgeText = (key: string): string | null => texts[key] ?? null

/** A text of the coordinator into its paragraphs (a blank line between two of them). */
export const paragraphsOf = (text: string): string[] => text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean)
