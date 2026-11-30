// The committees of the induction. Every inductor belongs to one and each committee has ONE coordinator. Each committee has ONE logo for ever,
// drawn once (public/comites): the golden one is for who coordinates the committee and everyone else gets it in the colour of the committee.
export type CommitteeKey = string // six have their logo (meraki, carrera, conzumo, caos, clausura, bienvenida); the others get a ring with their initial

export interface Committee {
  key: CommitteeKey
  name: string
  tagline: string // the line of the page of the committee in the passport
  ink: 1 | 2 | 3 | 4 | 5 // --ink-N in index.css: the colour of a committee that has no colour of its own (the old ones)
  color?: string | null // #rrggbb the coordi chose freely (0052); empty = the colour of its logo (the six) or its ink (the old ones)
  logoPath?: string | null // the picture uploaded in the seal workshop (0053): the logo is drawn from it; empty = the logo of always (the six) or the ring with the initial
  myth: string // one line under the tagline in the page of the committee
  description: string // what the committee is, a few lines: the general presentation of the passport (the same in every induction)
  phrase: string // its general phrase, next to its symbol (not the one of a theme)
  active?: boolean // a committee that was removed stays in old passports but is no longer offered
}

const BUILT_IN: Committee[] = [
  { key: 'clausura', name: 'Clausura', tagline: 'La bata de Homero', ink: 1, myth: 'La bata azul con la que Homero recitaba sus poemas.', description: 'El comité que cierra la semana de inducción: una obra de teatro para los neos, unos premios para ellos y, sobre todo, el momento en que honramos a los inducts que terminan su etapa. Cada uno deja su saco de inducción en un perchero, un cierre muy emotivo.', phrase: 'Cerrar una etapa con el corazón' },
  { key: 'meraki', name: 'Meraki', tagline: 'Con el alma, la pasión y el corazón', ink: 4, myth: 'Psique, el alma en forma de mariposa: servir con todo el corazón.', description: 'El comité de inducts para inducts. Nos recuerda que somos personas frágiles y que, antes de acompañar a los neos, tenemos que entender lo que sentimos nosotros. Su mariposa, el alma, es ese cuidado: primero nos cuidamos entre inducts para después darles eso mismo a quienes llegan.', phrase: 'Con el alma, la pasión y el corazón' },
  { key: 'conzumo', name: 'Conzumo', tagline: 'La copa de Dionisio', ink: 2, myth: 'La copa de vino del dios Dionisio.', description: 'El comité que les muestra a los neos los excesos de la vida universitaria: la fiesta, el baile, las apuestas, las sustancias. Les enseña que, al entrar a la universidad, todo eso queda a su disposición, y los invita a reflexionar: no está mal en sí, pero en exceso hace daño, y caer o no depende de ellos.', phrase: 'La decisión siempre es tuya' },
  { key: 'carrera', name: 'Carrera', tagline: 'Las olimpiadas', ink: 3, myth: 'Los juegos de la Grecia antigua: el corredor y la corona de laurel.', description: 'El comité que le enseña a los neos la universidad a través de una competencia sana: bases, retos y puntos que los hacen recorrer el campus, conocer sus espacios y a su gente. Todo lo que ocurre en CarreApp es obra de este comité.', phrase: 'Conocer la universidad compitiendo' },
  { key: 'caos', name: 'Caos', tagline: 'El fuego de Prometeo', ink: 5, myth: 'Prometeo amaba tanto a los humanos que les regaló el fuego: el fuego que enciende otros fuegos.', description: 'El comité de las muchas cosas, con dos misiones: que los neos vean que no van a trabajar solos, sin importar su carrera, porque el trabajo en equipo es fundamental en la facultad; y que sientan las preocupaciones de esta nueva etapa y descubran la red de apoyo que tienen a su alrededor.', phrase: 'Nadie camina solo' },
  { key: 'bienvenida', name: 'Bienvenida', tagline: 'Quien te recibe', ink: 1, myth: 'El chaleco de quien da la bienvenida: la primera cara que ven los neos.', description: 'El comité que induce a los neoinductores, los nuevos inductores. Los acompaña en su proceso para que se adapten más rápido y tengan nuevas herramientas a la hora de desempeñar su papel.', phrase: '' },
]

// The committees offered today (the active ones), as the coordinator keeps them in the panel (table `committees`, 0035). The list starts with the
// six the app was made with and is replaced when the database answers; it is changed IN PLACE so every screen that imported it sees the new one.
let everyCommittee: Committee[] = [...BUILT_IN]
export const COMMITTEES: Committee[] = [...BUILT_IN]
export function setCommittees(rows: { key: string; name: string; tagline: string | null; myth: string | null; ink: number; active: boolean; description?: string | null; general_phrase?: string | null; color?: string | null; logo_path?: string | null }[]) {
  if (rows.length === 0) return
  everyCommittee = rows.map((r) => ({ key: r.key, name: r.name, tagline: r.tagline ?? '', ink: ((r.ink >= 1 && r.ink <= 5 ? r.ink : 1) as Committee['ink']), myth: r.myth ?? '', description: r.description ?? '', phrase: r.general_phrase ?? '', color: r.color && /^#[0-9a-fA-F]{6}$/.test(r.color) ? r.color.toLowerCase() : null, logoPath: r.logo_path ?? null, active: r.active }))
  COMMITTEES.splice(0, COMMITTEES.length, ...everyCommittee.filter((c) => c.active))
}
export const allCommittees = () => everyCommittee

/** Every committee a record belongs to, the main one first, with whether they coordinate it. */
export function committeesOfRecord(r: { committee?: string | null; committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[] }): { key: string; lead: boolean }[] {
  const out: { key: string; lead: boolean }[] = []
  if (r.committee) out.push({ key: r.committee, lead: Boolean(r.committee_lead) })
  for (const key of r.extra_committees ?? []) if (!out.some((o) => o.key === key)) out.push({ key, lead: (r.extra_leads ?? []).includes(key) })
  return out
}

export function committeeOf(key: string | null | undefined): Committee | null {
  return everyCommittee.find((c) => c.key === key) ?? null
}

/** The committees the general section of the passport introduces, two to a page (the ones offered today). */
export const COMMITTEES_PER_PAGE = 2
export function committeeIntroPages(): Committee[][] {
  const pages: Committee[][] = []
  for (let i = 0; i < COMMITTEES.length; i += COMMITTEES_PER_PAGE) pages.push(COMMITTEES.slice(i, i + COMMITTEES_PER_PAGE))
  return pages
}

/** The six committees that have their logo, and the colour it takes for everyone who does not coordinate the committee. */
export const COMMITTEE_LOGOS: Record<string, string> = { meraki: 'morado', carrera: 'rojo', conzumo: 'vino', caos: 'naranja', clausura: 'azul oscuro', bienvenida: 'azul claro' }
export const hasLogo = (key: string | null | undefined): boolean => Boolean(key && (key in COMMITTEE_LOGOS || committeeOf(key)?.logoPath))
/** The six that come with their logo drawn in public/comites (a picture uploaded in the workshop takes its place). */
export const hasFileLogo = (key: string | null | undefined): boolean => Boolean(key && key in COMMITTEE_LOGOS)
/**
 * The three versions of every logo (made by scripts/tint-committee-logos.ts from the golden one on black). Who COORDINATES the committee always gets
 * the golden one on black, on any surface; everyone else gets the colour of the committee on the background of the surface (`negro` or `blanco`).
 *   dorado on negro `<key>.svg` · color on negro `<key>-color.svg` · color on blanco `<key>-blanco.svg`
 */
export type LogoTone = 'negro' | 'blanco'
/** The same three logos WITHOUT the name drawn in them (made by the script from each one): the name is then written over them, so it is the one of the committee. */
export const bakedLogoUrl = (key: string, gold = false, tone: LogoTone = 'negro'): string =>
  `/comites/${key}${gold ? '' : tone === 'blanco' ? '-blanco' : '-color'}-sin-nombre.svg`
/** Does the name drawn in the logo file of a committee (the one it was made with: «Bienvenida») still match its name? When it does not, the name is written over the file. */
export const fileNameMatches = (c: { key: string; name: string }): boolean =>
  c.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '') === c.key
export const logoUrl = (key: string, gold = false, tone: LogoTone = 'negro'): string =>
  `/comites/${key}${gold ? '' : tone === 'blanco' ? '-blanco' : '-color'}.svg`

/** The letters of a name as plain lower case (no accents, no spaces): what two committee names are compared by. */
export const plainName = (name: string): string => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')

/**
 * The key of a new committee: its name in plain letters, at most 20. When another committee already has that key («Comité de Convivencia y Bienestar» and
 * «Comité de Convivencia y Salud» give the same first 20 letters) a letter is added to it, so two different names never fight for one key. Null: the name
 * has fewer than 3 letters or no key is left.
 */
export function committeeKeyFor(name: string, taken: string[]): string | null {
  const base = plainName(name).slice(0, 20)
  if (base.length < 3) return null
  if (!taken.includes(base)) return base
  for (const letter of 'bcdefghijklmnopqrstuvwxyz') {
    const key = `${base.slice(0, 19)}${letter}`
    if (!taken.includes(key)) return key
  }
  return null
}

/** The CSS colour of a committee: the one the coordinator chose (any committee can be edited), or the one of its logo, or (the old ones) the ink it was given. */
export const committeeColour = (key: string, ink: number, color?: string | null): string => color ?? (hasFileLogo(key) ? `var(--committee-${key})` : `var(--ink-${ink})`)
