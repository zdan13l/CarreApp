// The seals that are made from a picture printed in one ink: the fifteen mythology stamps of the bases and the generation seals.
// Each picture is turned into ink in the browser (a luminance mask), so it takes the colour of the stamp and follows the theme.
// The pictures live in /public/sellos and are not precached: a phone only downloads the ones it shows.

const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]
const f = (n: number) => +n.toFixed(2)
const pt = (x: number, y: number) => `${f(x)},${f(y)}`
const poly = (n: number, r: number, rot: number, cx = 50, cy = 40) => 'M' + Array.from({ length: n }, (_, k) => pt(...polar(cx, cy, r, rot + (k * 360) / n))).join('L') + 'Z'
const scallop = (n: number, r: number, bump: number, cx = 50, cy = 40) => {
  let d = ''
  for (let k = 0; k < n; k++) {
    const [x1, y1] = polar(cx, cy, r, (k * 360) / n)
    const [x2, y2] = polar(cx, cy, r, ((k + 1) * 360) / n)
    d += `${k ? '' : 'M' + pt(x1, y1)}Q${pt(...polar(cx, cy, r + bump, ((k + 0.5) * 360) / n))} ${pt(x2, y2)}`
  }
  return d + 'Z'
}

// ---------- where the pictures come from ----------
const SEAL_DIR = '/sellos/'
const embedded = new Map<string, string>() // file -> data URL, filled before the PDF is drawn (an SVG turned into an image cannot fetch)
// A full address (the Storage of Supabase, the picture being edited in the browser as blob:/data:, a file of /public) is used as it is; only a
// bare file name is one of the pictures of /public/sellos. (A blob: preview read as `/sellos/blob:…` never loaded: the editor kept waiting.)
const isAddress = (file: string) => /^(https?:|blob:|data:|\/)/.test(file)
export const assetUrl = (file: string) => embedded.get(file) ?? (isAddress(file) ? file : SEAL_DIR + file)

export async function embedSealAssets(files: string[]): Promise<void> {
  for (const file of new Set(files)) {
    if (embedded.has(file)) continue
    const blob = await (await fetch(isAddress(file) ? file : SEAL_DIR + file)).blob()
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
    embedded.set(file, url)
  }
}

// ---------- the silhouettes (a 100 x 100 box: the frame above, the name band under it) ----------
export type FrameKind = 'circle' | 'hexagon' | 'octagon' | 'pentagon' | 'shield' | 'arch' | 'roundsq' | 'tablet' | 'oval' | 'wide' | 'scallop' | 'medal'
export interface Frame {
  outer: string
  inner: string
  box: [number, number, number, number] // where the picture goes
}
export const FRAMES: Record<FrameKind, Frame> = {
  circle: { outer: 'M13 40a37 37 0 1 0 74 0a37 37 0 1 0 -74 0Z', inner: 'M16.6 40a33.4 33.4 0 1 0 66.8 0a33.4 33.4 0 1 0 -66.8 0Z', box: [16.6, 6.6, 66.8, 66.8] },
  hexagon: { outer: poly(6, 37, -90), inner: poly(6, 33, -90), box: [21.4, 7, 57.2, 66] },
  octagon: { outer: poly(8, 38, -67.5), inner: poly(8, 34.4, -67.5), box: [15.6, 5.6, 68.8, 68.8] },
  pentagon: { outer: poly(5, 39, -90, 50, 42), inner: poly(5, 35, -90, 50, 42), box: [16, 8, 68, 66] },
  shield: { outer: 'M18 4H82V42C82 62 68 72 50 78C32 72 18 62 18 42Z', inner: 'M21 7H79V42C79 59 67 68 50 73C33 68 21 59 21 42Z', box: [21, 7, 58, 66] },
  arch: { outer: 'M14 77V38A36 36 0 0 1 86 38V77Z', inner: 'M18 73V38A32 32 0 0 1 82 38V73Z', box: [18, 6, 64, 67] },
  roundsq: { outer: 'M24 4H76Q86 4 86 14V66Q86 76 76 76H24Q14 76 14 66V14Q14 4 24 4Z', inner: 'M26 8H74Q82 8 82 16V64Q82 72 74 72H26Q18 72 18 64V16Q18 8 26 8Z', box: [18, 8, 64, 64] },
  tablet: { outer: 'M22 4H78L91 17V63L78 76H22L9 63V17Z', inner: 'M25 8H75L87 19V61L75 72H25L13 61V19Z', box: [13, 8, 74, 64] },
  oval: { outer: 'M20 40a30 37 0 1 0 60 0a30 37 0 1 0 -60 0Z', inner: 'M23.4 40a26.6 33.6 0 1 0 53.2 0a26.6 33.6 0 1 0 -53.2 0Z', box: [23.4, 6.4, 53.2, 67.2] },
  wide: { outer: 'M24 14H76Q94 14 94 40Q94 66 76 66H24Q6 66 6 40Q6 14 24 14Z', inner: 'M26 18H74Q90 18 90 40Q90 62 74 62H26Q10 62 10 40Q10 18 26 18Z', box: [10, 18, 80, 44] },
  scallop: { outer: scallop(18, 34, 3.4), inner: 'M18.4 40a31.6 31.6 0 1 0 63.2 0a31.6 31.6 0 1 0 -63.2 0Z', box: [18.4, 8.4, 63.2, 63.2] },
  // no outline of its own: the picture brings its ring and breaks out of it
  medal: { outer: '', inner: '', box: [13, 3, 74, 74] },
}

/** Where the middle of each silhouette is, top to bottom: they are drawn for a stamp with its name below, so a seal shown alone centres its view here. */
const FRAME_MIDDLE: Partial<Record<FrameKind, number>> = { pentagon: 38.3, shield: 41, arch: 39.5 }
export const frameMiddle = (shape: FrameKind) => FRAME_MIDDLE[shape] ?? 40

// ---------- a picture that is already ink ----------
export interface InkSource {
  file: string // under /sellos/: white = ink, transparent = paper
}

export type SealKey =
  | 'horus' | 'anubis' | 'khepri' | 'mjolnir' | 'loki' | 'cuervos' | 'zeus' | 'pegaso' | 'poseidon'
  | 'jaguar' | 'aguila' | 'mictlan' | 'dragon' | 'wukong' | 'tigre'
export interface MythSeal extends InkSource {
  key: string // one of SealKey, or the id of a seal the coordinator uploaded
  color?: string // only the uploaded seals: their own ink (the app's seals take it from --seal-<key>)
  name: string
  story: string // what it is, for the inductor who staffs the base: its mythology and what it refers to
  culture: string // the key of the culture in the Mitologías theme
  frame: FrameKind
  wings?: boolean // Pegasus: the wings are drawn over the picture, which has none
  generic?: boolean // a base without a seal: its frame with the initials of its name (`name` is the base's)
}

/** The seal of a base that has none (its carrera has no free seal, 0060): a plain ring with the initials of the base. */
export const genericSeal = (baseName: string): MythSeal => ({
  key: 'generic',
  name: baseName,
  story: 'Esta base todavía no tiene un sello propio: imprime uno genérico con su nombre.',
  culture: 'otra',
  frame: 'circle',
  file: '',
  generic: true,
})
export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(w))
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || name.trim().charAt(0).toUpperCase()

export const MYTH_SEALS: MythSeal[] = [
  { key: 'horus', name: 'El ojo de Horus', story: 'El ojo de Horus, el dios halcón del cielo egipcio, protege y sana: es el ojo que todo lo ve y cuida a quien lo lleva.', culture: 'egipcia', frame: 'wide', file: 'ink/horus.png' },
  { key: 'anubis', name: 'Anubis', story: 'Anubis, el dios con cabeza de chacal, guía a las almas por el inframundo y vigila el pesaje de sus corazones.', culture: 'egipcia', frame: 'oval', file: 'ink/anubis.png' },
  { key: 'khepri', name: 'Khepri, el escarabajo alado', story: 'Khepri, el escarabajo alado, empuja el sol cada mañana por el cielo: símbolo de renacer y de empezar de nuevo.', culture: 'egipcia', frame: 'octagon', file: 'ink/khepri.png' },
  { key: 'mjolnir', name: 'Mjölnir, el martillo de Thor', story: 'Mjölnir es el martillo de Thor, el dios del trueno: defiende a dioses y humanos de los gigantes y bendice lo que toca.', culture: 'nordica', frame: 'circle', file: 'ink/mjolnir.png' },
  { key: 'loki', name: 'Loki, el casco de cuernos', story: 'Loki, el embaucador nórdico: dios del fuego y las travesuras, capaz de cambiar de forma. Lleva su casco de cuernos.', culture: 'nordica', frame: 'shield', file: 'ink/loki.png' },
  { key: 'cuervos', name: 'Hugin y Munin, los cuervos de Odín', story: 'Hugin (el pensamiento) y Munin (la memoria) son los cuervos de Odín: vuelan por el mundo y le cuentan todo lo que ven.', culture: 'nordica', frame: 'arch', file: 'ink/cuervos.png' },
  { key: 'zeus', name: 'Zeus, el rayo en alto', story: 'Zeus, rey de los dioses del Olimpo, gobierna el cielo y lanza el rayo con el que impone la justicia.', culture: 'griega', frame: 'hexagon', file: 'ink/zeus.png' },
  { key: 'pegaso', name: 'Pegaso, el salto con alas', story: 'Pegaso es el caballo alado que nació de Medusa: voló hasta el Olimpo y llevó los rayos de Zeus.', culture: 'griega', frame: 'circle', file: 'ink/pegaso.png', wings: true },
  { key: 'poseidon', name: 'Poseidón, rey de los mares', story: 'Poseidón, dios de los mares, agita las olas con su tridente y hace temblar la tierra cuando se enfurece.', culture: 'griega', frame: 'medal', file: 'ink/poseidon.png' }, // the letters of the ring of the original are a solid ring
  { key: 'jaguar', name: 'El jaguar', story: 'El jaguar era el guardián de la noche y del inframundo para los pueblos de México: símbolo de la fuerza y de los guerreros.', culture: 'mexicana', frame: 'tablet', file: 'ink/jaguar.png' },
  { key: 'aguila', name: 'El águila de alas abiertas', story: 'El águila es el ave del sol. Según la leyenda mexica, un águila sobre un nopal mostró dónde fundar Tenochtitlán.', culture: 'mexicana', frame: 'pentagon', file: 'ink/aguila.png' },
  { key: 'mictlan', name: 'Mictlán, el rostro con la lengua', story: 'Mictlán es el inframundo mexica: las almas lo cruzaban en nueve niveles hasta llegar a su señor, Mictlantecuhtli.', culture: 'mexicana', frame: 'scallop', file: 'ink/mictlan.png' },
  { key: 'dragon', name: 'El dragón y la perla', story: 'El dragón chino trae la lluvia y la buena suerte, y persigue la perla, que representa la sabiduría.', culture: 'china', frame: 'octagon', file: 'ink/dragon.png' },
  { key: 'wukong', name: 'Sun Wukong, el Rey Mono', story: 'Sun Wukong, el Rey Mono de «Viaje al Oeste»: ingenioso, travieso e imparable, con su bastón mágico.', culture: 'china', frame: 'oval', file: 'ink/wukong.png' },
  { key: 'tigre', name: 'El tigre blanco, Baihu', story: 'El tigre blanco, Baihu, es uno de los cuatro guardianes del cielo chino: protege el oeste y simboliza el valor.', culture: 'china', frame: 'circle', file: 'ink/tigre.png' },
]

/** The order bases take the seals in: the cultures alternate, so five bases already get one of each. */
export const SEAL_ORDER: SealKey[] = [
  'horus', 'mjolnir', 'zeus', 'jaguar', 'dragon', 'anubis', 'loki', 'pegaso', 'aguila', 'wukong', 'khepri', 'cuervos', 'poseidon', 'mictlan', 'tigre',
]
export const sealOf = (key: string) => MYTH_SEALS.find((s) => s.key === key) ?? MYTH_SEALS[0]

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// The seal of each base of the Carrera. Since 0060 the coordi chooses it (`bases.seal_key`: one of the 15 of the app, in a carrera of Mitologías,
// or one of the seals uploaded for the carrera), and the screens that load the bases read it too (`setBaseSeals`); a base without one prints the
// generic seal with its name. Before 0060 (and for a base the screen did not load: an old stamp in a passport) the old way stays: every screen
// tells this list which bases there are (`registerSealRoster`), the i-th base by id takes the i-th seal, and an unknown one a seal drawn from its id.
let customSeals: (MythSeal & { eventId: string | null })[] = []
let roster = new Map<string, number>()
let rosterIds: string[] = []
let rosterEvent: string | null = null
// the seals a carrera can use: the 15 of the app plus the ones uploaded FOR that carrera (a seal belongs to one inducción)
const allSeals = (eventId: string | null = rosterEvent): MythSeal[] => [...SEAL_ORDER.map(sealOf), ...customSeals.filter((c) => c.eventId === eventId)]
export const sealCount = (eventId?: string | null) => allSeals(eventId ?? rosterEvent).length
// the seals the coordi edited for a base of a carrera (shape, colour, picture): by base id
let baseOverrides = new Map<string, { shape: FrameKind; color: string; file: string | null }>()
export const setBaseOverrides = (m: Map<string, { shape: FrameKind; color: string; file: string | null }>) => {
  baseOverrides = m
}
export function registerSealRoster(ids: string[], eventId: string | null = null) {
  rosterIds = ids
  rosterEvent = eventId
  const n = allSeals().length
  roster = new Map([...new Set(ids)].sort().map((id, i) => [id, i % n]))
}
// the chosen seal of each base (0060), and the edits of the 15 of the app made for one carrera (event_seals of kind 'seal', by `event:key`)
const baseSeals = new Map<string, { event: string; name: string; key: string | null }>()
let sealEdits = new Map<string, { shape: FrameKind; color: string; file: string | null }>()
export const setBaseSeals = (rows: { id: string; event_id: string; name: string; seal_key: string | null }[]) => {
  for (const r of rows) baseSeals.set(r.id, { event: r.event_id, name: r.name, key: r.seal_key })
}
export const setSealEdits = (m: Map<string, { shape: FrameKind; color: string; file: string | null }>) => {
  sealEdits = m
}
export const isAppSeal = (key: string) => (SEAL_ORDER as string[]).includes(key)
/** One seal of a carrera as it prints: one of the 15 of the app with the edit made for that carrera, or one uploaded for it. */
export function poolSeal(eventId: string, key: string): MythSeal | null {
  if (isAppSeal(key)) {
    const seal = sealOf(key)
    const edited = sealEdits.get(`${eventId}:${key}`)
    return edited ? { ...seal, frame: edited.shape, color: edited.color, file: edited.file ?? seal.file } : seal
  }
  return customSeals.find((c) => c.key === key) ?? null
}
/** The seals a carrera gives its bases, in order: the 15 of the app when it is of Mitologías, then the ones uploaded for it. */
export const poolOf = (eventId: string, appSeals: boolean): MythSeal[] =>
  [...(appSeals ? SEAL_ORDER : []), ...customSeals.filter((c) => c.eventId === eventId).map((c) => c.key)].map((k) => poolSeal(eventId, k)!).filter(Boolean)
/** The key of the seal a base prints (0060), `null` when it has none, `undefined` when it is not known (before 0060). */
export const sealKeyOfBase = (baseId: string) => baseSeals.get(baseId)?.key

export const sealForSeed = (seed: string): MythSeal => {
  const chosen = baseSeals.get(seed)
  if (chosen) return chosen.key ? (poolSeal(chosen.event, chosen.key) ?? genericSeal(chosen.name)) : genericSeal(chosen.name)
  const list = allSeals()
  const seal = list[roster.get(seed) ?? hash(seed || 'base') % SEAL_ORDER.length]
  const edited = baseOverrides.get(seed)
  return edited ? { ...seal, frame: edited.shape, color: edited.color, file: edited.file ?? seal.file } : seal
}

export interface CustomSealRow { id: string; name: string; culture: string; color: string; path: string; story: string | null; event_id?: string | null }
export function setCustomSeals(rows: CustomSealRow[], urlOf: (path: string) => string) {
  customSeals = rows.map((r) => ({
    key: r.id,
    name: r.name,
    story: r.story ?? 'Un sello propio de la carrera.',
    culture: r.culture,
    frame: 'circle' as const,
    file: urlOf(r.path),
    color: r.color,
    eventId: r.event_id ?? null,
  }))
  registerSealRoster(rosterIds, rosterEvent) // the list grew: the bases are dealt the seals again
}
export const customSealList = (eventId?: string | null) => (eventId === undefined ? customSeals : customSeals.filter((c) => c.eventId === eventId))

export const sealInkVar = (seed: string) => {
  const seal = sealForSeed(seed)
  if (seal.generic) return 'var(--text-muted)'
  return seal.color ?? `var(--seal-${seal.key})`
}

// ---------- the generations ----------
// The generations are a GLOBAL catalog (table `generations`, migration 0039): permanent, shared by every inducción. Each has the seal the app
// brings (a silhouette + a picture) and, once the coordi edits it, its own shape, colour and picture. Before the migration (or offline) the list the
// app was made with is used. The list is changed IN PLACE, like the committees, so every screen that imported it sees the new one.
export type GenerationKey = string // the name without accents or spaces: 'champinones', 'barbies'…
export interface GenerationSeal {
  key: GenerationKey
  name: string
  term: string | null // the semester they entered (2X10 first half of the year, 2X30 second half, 2X20 intersemestral)
  kind: 'arch' | 'ticket' | 'block' | 'spool' | null // the silhouette of the seal the app brings; null: it brings none yet
  ink: 1 | 2 | 3 | 4 | 5
  source?: InkSource // the picture the app brings
  logo?: GenerationLogo // a logo that is the whole seal by itself (its own frame, name and year, in its own colours)
  shape?: Exclude<FrameKind, 'medal'> // the seal the coordi edited: its shape, its colour and (optionally) its own picture
  color?: string
  imageUrl?: string
}

export interface GenerationLogo {
  file: string // in /public/sellos
  ratio: number // width / height
  tone: string // the colour the page of the generation takes from it
  pill?: boolean // its outline has straight sides: the disc that frames it has them too
  round?: { fit: number; lift?: number } // its outline is a shape of its own: it goes inside a round disc, not on a wide one
}

// the whole logo the coordi sent for a generation, cut to its outline, by the key of the generation (the table does not know about them).
// `round`: one with a shape of its own sits inside a round disc: `fit` is its width on it and `lift` how far up its middle goes, in discs
// the «OG's» is the generation the table calls «toño»: both names carry the logo, so renaming it does not lose it
const OGS_LOGO: GenerationLogo = { file: 'generaciones/ogs.webp', ratio: 635 / 840, tone: 'var(--logo-ogs)', round: { fit: 0.68 } } // the hourglass and the lamp, a shield
const GENERATION_LOGOS: Record<string, GenerationLogo> = {
  tono: OGS_LOGO,
  ogs: OGS_LOGO,
  textiles: { file: 'generaciones/textiles.webp', ratio: 677 / 840, tone: 'var(--logo-textiles)', round: { fit: 0.66 } }, // the T of thread, a spool
  funados: { file: 'generaciones/funados.webp', ratio: 713 / 840, tone: 'var(--logo-funados)', round: { fit: 0.78 } }, // the hooded one, a hexagon
  fantasmitas: { file: 'generaciones/fantasmitas.webp', ratio: 839 / 840, tone: 'var(--logo-fantasmitas)', round: { fit: 0.9 } }, // the shooting star
  champinones: { file: 'generaciones/champinones.webp', ratio: 840 / 783, tone: 'var(--logo-champinones)', round: { fit: 0.8, lift: 0.09 } }, // the mushroom, a triangle
  peluches: { file: 'generaciones/peluches.webp', ratio: 840 / 823, tone: 'var(--logo-peluches)', round: { fit: 0.77 } }, // the teddy bear
  barbies: { file: 'generaciones/barbies.webp', ratio: 840 / 541, tone: 'var(--logo-barbies)', pill: true }, // the girl with the ponytail
  minichips: { file: 'generaciones/minichips.webp', ratio: 840 / 661, tone: 'var(--logo-minichips)' }, // the crowned cookie
}

const BUILT_IN_GENERATIONS: GenerationSeal[] = [
  { key: 'champinones', name: 'Champiñones', term: '2510', kind: null, ink: 2, logo: GENERATION_LOGOS.champinones },
  { key: 'peluches', name: 'Peluches', term: '2610', kind: null, ink: 5, logo: GENERATION_LOGOS.peluches },
  { key: 'barbies', name: 'Barbies', term: '2630', kind: null, ink: 4, logo: GENERATION_LOGOS.barbies },
  { key: 'minichips', name: 'Minichips', term: '2710', kind: null, ink: 3, logo: GENERATION_LOGOS.minichips },
  { key: 'textiles', name: 'Textiles', term: null, kind: null, ink: 1, logo: GENERATION_LOGOS.textiles },
]
export const GENERATIONS: GenerationSeal[] = [...BUILT_IN_GENERATIONS]

export interface GenerationRow {
  key: string
  name: string
  term: string | null
  sort_order: number
  kind: GenerationSeal['kind']
  ink: number
  source_file: string | null
  shape: Exclude<FrameKind, 'medal'> | null
  color: string | null
  image_path: string | null
}
export function setGenerations(rows: GenerationRow[], urlOf: (path: string) => string) {
  if (rows.length === 0) return
  const list = [...rows].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)).map((r): GenerationSeal => ({
    key: r.key,
    name: r.name,
    term: r.term,
    kind: r.kind,
    ink: (r.ink >= 1 && r.ink <= 5 ? r.ink : 1) as GenerationSeal['ink'],
    source: r.source_file && !logoOfGeneration(r.key) ? { file: r.source_file } : undefined, // a logo replaces the drawing it had before
    logo: logoOfGeneration(r.key), // the table does not know about logos: the app brings them, by the key of the generation
    shape: r.shape ?? undefined,
    color: r.color ?? undefined,
    imageUrl: r.image_path ? urlOf(r.image_path) : undefined,
  }))
  GENERATIONS.splice(0, GENERATIONS.length, ...list)
}

/** Does this generation have a seal to show (the app's own or the one the coordi edited)? */
export const hasGenerationSeal = (g: GenerationSeal) => Boolean(g.kind || g.shape || g.logo)
/** The logo the app brings for a generation (by its key). */
export const logoOfGeneration = (key: string): GenerationLogo | undefined => GENERATION_LOGOS[key]
/** The colour of a logo as the accent of a card of the coordi: mixed with the letters so a dark one also reads in the dark theme. */
export const logoAccent = (logo: GenerationLogo) => `color-mix(in srgb, ${logo.tone} 68%, var(--text))`
/** The picture inside the edited seal: the one uploaded for it, else the one the app brings. */
export const generationPicture = (g: GenerationSeal): string | undefined => g.imageUrl ?? g.source?.file ?? (g.shape ? undefined : g.logo?.file) // a logo is not ink: it never goes inside a silhouette

/** The key of a generation from its name: no accents, no spaces, lower case (the same rule the database uses). */
export const generationKeyOf = (text: string) => plain(text)
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')

/** "Barbies / Pendiente" -> the generations of the text that this version knows, in order. */
export function generationsOf(text: string | null | undefined): GenerationSeal[] {
  if (!text) return []
  return text
    .split(/[/,+]/)
    .map((part) => GENERATIONS.find((g) => g.key === plain(part)))
    .filter((g): g is GenerationSeal => Boolean(g))
}

/** Every picture file the seals can use (for the PDF). */
export const allSealFiles = () => [...new Set([...MYTH_SEALS.map((s) => s.file), ...GENERATIONS.flatMap((g) => (g.source ? [g.source.file] : []))])]
/** The generations of a text whose seal can be shown. */
export const sealedGenerationsOf = (text: string | null | undefined) => generationsOf(text).filter(hasGenerationSeal)
