// The personal passport (migration 0023), checked statically: who can open what, what each version of the booklet reads,
// and the traps that already bit once (the control-tower class on the booklet itself hid its cover).
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findChains, rootPath, sourceFiles } from './helpers'

const read = (p: string) => fs.readFileSync(rootPath(p), 'utf8')

describe('who opens the passport', () => {
  const app = read('src/App.tsx')
  const auth = read('src/lib/auth.tsx')

  it('/pasaporte is for the personal login only, and signing in sends it there', () => {
    expect(app).toMatch(/path="\/pasaporte" element=\{<RequireRole role="member"><MemberHome \/><\/RequireRole>\}/)
    expect(auth).toMatch(/member: '\/pasaporte'/)
  })

  it('a login without profile is looked up as a passport; a missing table is not mistaken for a network failure', () => {
    expect(auth).toMatch(/from\('passports'\)\.select\('id, username, full_name, photo_path'\)/)
    expect(auth).toMatch(/role: 'member'/)
    expect(auth).toMatch(/failed: Boolean\(passport\.error && !passport\.error\.code\)/)
  })

  it('the coordinator creates it through the server (the service role), as a passport and never as a profile', () => {
    const api = read('api/users.ts')
    expect(api).toMatch(/role === 'member'\s*\n?\s*\? await admin\.from\('passports'\)/)
    expect(read('src/lib/usersApi.ts')).toMatch(/createPassportUser[\s\S]*role: 'member'/)
  })
})

describe('the passport screen reads only the passport', () => {
  const tables = (file: string) => new Set(findChains(sourceFiles('src').filter((s) => s.file.endsWith(file))).map((c) => c.table))

  it('MemberHome touches no table of the live operation (teams, bases, matches, scores, profiles…)', () => {
    expect([...tables('pages/MemberHome.tsx')].sort()).toEqual(['passport_inductions', 'passport_records', 'passport_stamps', 'passport_words', 'passports', 'term_committees'])
    const text = read('src/pages/MemberHome.tsx')
    expect(text).toMatch(/rpc\('my_passport_context'\)/)
    expect(text).toMatch(/rpc\('my_live_stamps'\)/)
  })

  it('it refreshes when a Carrera starts or ends (the stamps are archived then)', () => {
    expect(read('src/pages/MemberHome.tsx')).toMatch(/useRealtimeReload\(\['events'\]/)
  })

  it('a refresh that fails keeps the passport on screen instead of showing it empty', () => {
    const text = read('src/pages/MemberHome.tsx')
    expect(text).toMatch(/setFailed\(true\)/)
    expect(text).toMatch(/if \(data\) return <MemberPage data=\{data\} actions=\{actions\} \/>/)
  })
})

describe('one passport for the whole life in the induction', () => {
  const pass = read('src/components/MemberPassport.tsx')
  const page = read('src/components/MemberPage.tsx')
  const css = read('src/index.css')

  it('the cover and the identity page are general: the golden logo of the group of the career on the cover, never a theme, a committee, a role or a partner', () => {
    const cover = pass.slice(pass.indexOf("{phase !== 'open' && ("), pass.indexOf("{phase === 'open' && createPortal("))
    expect(cover).toMatch(/<GroupLogo career=\{career\} size=\{\d+\} gold \/>/) // the logo made for each group of careers, printed in gold, not the generic mark
    expect(cover).not.toMatch(/CareerEmblem|<Insignia/)
    expect(cover).toMatch(/className="pp-cover-sub">Inducción</)
    expect(cover).not.toMatch(/Inducción Javeriana/) // the cover says only «Inducción»
    for (const word of ['theme', 'culture', 'committee', 'role', 'ctx', 'partners']) expect(cover, word).not.toContain(word)
    const dni = pass.slice(pass.indexOf("if (spec.kind === 'dni')"), pass.indexOf("} else if (spec.kind === 'insignias'"))
    for (const word of ['theme', 'culture', 'committee', 'role', 'partners', 'ctx']) expect(dni, word).not.toMatch(new RegExp(`\\b${word}\\b`))
    expect(dni).toMatch(/<dt>Ingresó<\/dt>/) // only the word «Ingresó»
    expect(dni).not.toMatch(/Inductor<|dni-band|Documento de identidad ·/) // no golden tags on the identity sheet
    expect(dni).toMatch(/Generación/)
    expect(dni).not.toMatch(/<Insignia|SongPlayer|TextSeal|GenerationSeals|«/) // no seals, no song and no guillemets around the nickname here
    // the identity page is printed in the colour of the group of careers, with its logo as the watermark
    expect(dni).toMatch(/groupStyle\(logo\.colour\)/)
    expect(dni).toMatch(/className="dni-mark" aria-hidden="true"><GroupLogo career=\{career\} size=\{300\} \/>/) // centred behind the four figures
    expect(dni).toMatch(/<p className="dni-group">/) // the group they belong to is written...
    expect(dni).not.toMatch(/dni-careers|secondCareer/) // ...and the careers are left to the insignias
    expect(css).toMatch(/\.dni-hero \{[^}]*background: var\(--group-ink\)/)
    expect(css).toMatch(/\.dni-group \{[^}]*var\(--group-ink\)/)
    expect(css).not.toMatch(/\.dni-stats[^{]*\{[^}]*border/) // no lines cutting the figures apart
  })

  it('who has no photo gets the campus printed in the colour of their group and their initials in relief inside two rings', () => {
    const page = read('src/components/MemberPassport.tsx')
    expect(page).toMatch(/className="dni-hero-campus" src="\/campus-800\.jpg" alt=""/)
    expect(page).toMatch(/className="dni-hero-monogram" aria-hidden="true"><i><b>\{initialsOf\(person\.full_name\)\}<\/b><\/i>/)
    const css = read('src/index.css')
    expect(css).toMatch(/\.dni-hero img\.dni-hero-campus \{[^}]*grayscale\(1\)[^}]*mix-blend-mode: multiply/)
    expect(css).toMatch(/\.dni-hero-monogram \{[^}]*container-type: size/) // the rings and the letters shrink with the photo area
    expect(css).toMatch(/\.dni-hero-monogram b \{[^}]*font-size: 55cqw[^}]*text-shadow/)
  })

  it('it looks the same for everyone: no version per role and no control tower', () => {
    expect(pass).toMatch(/<section className="pp"/)
    expect(css).not.toMatch(/\.member\.role-/)
    expect(page).not.toMatch(/tower/)
    expect(read('src/index.css')).not.toMatch(/\.member-tower/)
  })

  it('every induction has its own pages in its own theme: the induction, the committee and the visas; blank pages wait at the end', () => {
    expect(pass).toMatch(/specs\.push\(\{ kind: 'induction', record \}\)/)
    expect(pass).toMatch(/specs\.push\(\{ kind: 'committee', record, committee: m\.key/) // one page for each committee of the person
    expect(pass).toMatch(/export const BLANK_PAGES = 2/)
    expect(pass).toMatch(/className="theme-number">\{record\.term\.name\}/) // the cover of the induction: its number...
    expect(pass).toMatch(/\{theme\.name\}<\/h2>/) // ...and its theme
    expect(pass).toMatch(/lettersOf\(record, data\.words \?\? \[\], readerOf\(data, record\)\)/) // the letters written to this person, each with its signature
  })

  it('the pages of an induction come in ONE order: cover, words of all the coordis, subtheme, words of the coordi of the group, committee and its words, group or base, visas', () => {
    const order = ["kind: 'induction', record }", "l.kind === 'coordis'", "kind: 'subtheme', record }", "l.kind === 'to_group'", "kind: 'committee', record, committee: m.key", "kind: 'team', record }", "kind: 'visa', record"]
    const at = order.map((piece) => pass.indexOf(piece, pass.indexOf('export function pageSpecsOf')))
    expect(at.every((i) => i > 0)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(pass).toMatch(/Tu subtemática · /)
    expect(pass).toMatch(/<div className="pp-career">/)
    expect(pass).toMatch(/'Tripulación' : 'Pasajeros'/)
  })

  it('the golden stamp with a photo: the group of a runner, the base of a base inductor', () => {
    expect(pass).toMatch(/record\.role === 'runner' && ctx\?\.team_name/)
    expect(pass).toMatch(/record\.role === 'base' && ctx\?\.base_name/)
    expect(read('src/components/Seals.tsx')).toMatch(/export function PhotoSeal/)
  })

  it('the identity sheet stays still: the whole photo with the names centred on it, and it only scrolls as a last resort', () => {
    expect(css).toMatch(/\.dni-hero img \{[^}]*object-fit: cover/)
    expect(css).toMatch(/\.dni-hero-name \{[^}]*text-align: center/)
    expect(css).toMatch(/\.leaf\.dni-leaf \{[^}]*overflow: hidden auto/)
    expect(css).not.toMatch(/\.dni-bars \{ display: none/) // the barcode is on every phone: what gives way is the photo
    expect(css).not.toMatch(/\.dni-band|\.dni-chip|\.dni-micro/)
  })

  it('the passport never cuts a word with a hyphen: the text stays justified and the lines are longer instead', () => {
    expect(css).not.toMatch(/hyphens:\s*auto/)
    expect(css).toMatch(/\.pp-screen \.leaf, \.committee-zoom-info \{ hyphens: none/)
    expect(css).toMatch(/\.pp-screen \.leaf \{ padding-inline: \.95rem; \}/)
    expect(css).toMatch(/\.pp-screen \.words-text, \.pp-screen \.pp-about \{ text-align: justify; text-justify: inter-word/)
    expect(css).toMatch(/\.pp-show-story p \{[^}]*text-align: justify[^}]*hyphens: none/)
  })

  it('the cover shows only the logo of the group: no plate, ring or second circle around it', () => {
    const plate = css.split('\n').filter((l) => l.startsWith('.pp-plate'))
    expect(plate.join('\n')).not.toMatch(/border-radius: 50%|box-shadow: 0 0 0|::before/)
    expect(css).toMatch(/\.pp-plate > svg \{ width: 100%; height: 100%;/)
    expect(read('src/lib/passportPdf.ts')).not.toMatch(/<circle cx="300" cy="290" r="152"/)
  })

  it('the insignias are ONE sheet: the medals on their rail and the Cruz San Pedro Claver on a card that opens its story', () => {
    expect(pass).toMatch(/\| \{ kind: 'insignias'; medals: PersonMedal\[\] \}/)
    expect(pass).toMatch(/spec\.kind === 'insignias'[\s\S]*className=\{`medal-rail[\s\S]*<Insignia[\s\S]*className="cruz-card"[\s\S]*Conocer su historia/)
    expect(read('src/lib/passportIndex.ts')).toMatch(/case 'insignias':\s*return spec\.medals\.length > 1 \? 'Tus insignias' : 'Tu insignia'/)
    const css = read('src/index.css')
    expect(css).toMatch(/button\.cruz-card \{[^}]*background: [^;]*var\(--cruz-card\)/) // the card is blue, never gold
    expect(css).toMatch(/button\.cruz-card > svg \{ position: absolute/) // the Cruz peeks over the card
    expect(css).toMatch(/\.leaf\.insignias-leaf \{ container-type: size/) // the medals shrink on a short phone
    // drawn as the real one: its name across the gold disc, the cross of eight bars and the ribbon with the sky blue
    const cruz = read('src/components/CruzMedal.tsx')
    expect(cruz).toMatch(/S\. PEDRO CLAVER<\/text>/)
    expect(cruz).toContain('<MedalRibbon')
    for (const colour of ['--puj-yellow', '--puj-white', '--cruz-celeste']) expect(read('src/components/MedalRibbon.tsx'), colour).toContain(`var(${colour})`)
    expect(read('src/lib/passportPdf.ts')).toContain('--cruz-celeste:')
  })

  it('the cover has its own engraving (the swirl of the app background stays in the background) and a golden «Toca para abrir»', () => {
    expect(css).not.toMatch(/button\.pp-cover\.ghost::before \{[^}]*login-pattern/)
    expect(css).toMatch(/button\.pp-cover\.ghost::before \{\s*background:\s*repeating-radial-gradient/)
    expect(pass).toMatch(/<Fingerprint[^>]*\/>Toca para abrir/)
    expect(css).toMatch(/\.pp-cover-hint \{[^}]*background: var\(--foil\)/)
    expect(css).toMatch(/@keyframes pp-hint/)
    expect(css.slice(css.lastIndexOf('@keyframes pp-hint'))).toMatch(/prefers-reduced-motion: reduce\) \{ \.pp-cover-hint::after \{ animation: none; \} \}/) // quiet for who asks for less motion, declared after the animation
  })

  it('the machine-readable zone breathes: its fillers are fainter and it has room between letters and lines', () => {
    expect(read('src/components/Mrz.tsx')).toMatch(/split\(\/\(<\+\)\/\)/)
    expect(css).toMatch(/\.mrz i \{ font-style: normal; opacity: \.36; \}/)
    expect(css).toMatch(/\.pp-cover \.mrz, \.pp-screen \.leaf \.mrz \{[^}]*line-height: 2\.05[^}]*letter-spacing: \.14em/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/function ocrLine[\s\S]*tspan fill-opacity/)
  })

  it('the cover opens on a tap and waits for it, like the passport of the group', () => {
    expect(pass).toMatch(/setPhase\('opening'\)/)
    expect(pass).toMatch(/Toca para abrir/)
  })

  it('every culture has its colour, its mark and its border', () => {
    const emblem = read('src/components/CultureEmblem.tsx')
    for (const c of ['nordica', 'griega', 'mexicana', 'china', 'egipcia']) {
      expect(css).toMatch(new RegExp(`\\.culture-${c} \\{ --culture-bright`))
      expect(emblem).toMatch(new RegExp(`${c}: `))
    }
    for (const o of ['griega', 'nordica', 'mexicana', 'china', 'egipcia']) expect(emblem).toMatch(new RegExp(`\n  (// [^\n]*\n  )?${o}: \{`))
    expect(emblem).toMatch(/culture === 'general'/)
  })

  it('the cover is the size of the phone and, once open, the passport takes the WHOLE screen until it is closed', () => {
    expect(css).toMatch(/button\.pp-cover\.ghost \{[^}]*height: clamp\(520px, calc\(100dvh - 13\.5rem\), 780px\)/)
    expect(css).toMatch(/\.pp-screen \{\s*position: fixed; inset: 0;/)
    expect(pass).toMatch(/createPortal\(\s*<div className="pp-screen member"/)
    expect(pass).toMatch(/aria-label="Cerrar el pasaporte"/)
    expect(pass).toMatch(/useScrollLock\(shown !== null \|\| phase === 'open'\)/) // the page behind does not move
    expect(pass).toMatch(/e\.key === 'Escape'/)
    expect(pass).toMatch(/stopSong\(\)\s*setShown\(null\)\s*setIndexOpen\(false\)\s*setPhase\('closed'\)/) // closing stops the music and gives the cover back
  })

  it('the passport tab is fixed to the phone (nothing to scroll) and the two account cards of the profile start folded', () => {
    expect(css).toMatch(/html:has\(\.member-view:not\(\[hidden\]\)\), body:has\(\.member-view:not\(\[hidden\]\)\) \{[^}]*overflow: hidden; overscroll-behavior: none;/)
    expect(css).toMatch(/\.page:has\(> \.member-view:not\(\[hidden\]\)\) \{ position: fixed; inset: 0;/)
    expect(css).toMatch(/\.member-view button\.pp-cover\.ghost \{ height: min\(100%, 780px\); \}/)
    const profile = read('src/components/MemberProfile.tsx')
    expect(profile).toMatch(/useState<'username' \| 'password' \| null>\(null\)/)
    for (const which of ['username', 'password']) expect(profile).toContain(`hidden={open !== '${which}'}`)
    expect(css).toMatch(/\.profile-card \.form\[hidden\] \{ display: none; \}/)
  })

  it('on a short phone the photo of the identity sheet gives way, never the data; nothing of the data is squeezed', () => {
    expect(css).toMatch(/\.pp-screen \.leaf > \.dni-hero \{[^}]*flex: 100 1 0;[^}]*max-height: calc\(100cqw \+ 1\.9rem\)/) // a whole square when it fits
    expect(css).toMatch(/\.leaf\.dni-leaf \{ container-type: size;/)
    expect(css).not.toMatch(/\.leaf \.dni-stats \{[^}]*grid-auto-flow: column/) // two by two on every phone
    expect(read('src/components/MemberPassport.tsx')).not.toContain('dni-hero-blur') // no side bars
  })

  it('lies on the patterned page of the base; open, its background is the opposite of the theme so the sheet stands out', () => {
    expect(read('src/components/MemberPage.tsx')).toMatch(/className="member-view"/)
    expect(css).toMatch(/html:has\(\.member-view\), body:has\(\.member-view\) \{ background: #fff url\(\/login-pattern\.svg\)/)
    expect(css).toMatch(/:root:not\(\[data-theme='light'\]\) html:has\(\.member-view\) \{\s*background: linear-gradient/)
    expect(css).toMatch(/\.pp-screen \{[^}]*url\(\/login-pattern-dark\.svg\)/) // light theme: night behind the paper
    expect(css).toMatch(/:root:not\(\[data-theme='light'\]\) \.pp-screen \{ background: #fff url\(\/login-pattern\.svg\)/) // dark theme: day
    expect(css).toMatch(/\.pp-bar, \.pp-foot \{ background: var\(--pass-navy\)/) // their white letters need the navy under them
  })

  it('the cover never names an induction: its machine-readable lines are the ones of the passport, whatever page was left open', () => {
    expect(pass).toMatch(/const passportLines: \[string, string\] = \[/)
    expect(pass).toMatch(/<Mrz lines=\{passportLines\} \/>\s*<span className="pp-cover-hint">/)
    expect(pass.slice(pass.indexOf('const passportLines'), pass.indexOf('let footer = passportLines'))).not.toMatch(/term|theme/)
  })

  it('paints the cover of an induction for the whole theme, navy and gold, with nothing of the subtheme of the person, also in the PDF', () => {
    const cover = pass.slice(pass.indexOf("if (spec.kind === 'induction') {"), pass.indexOf("} else if (spec.kind === 'subtheme')"))
    expect(cover).toMatch(/articleStyle = WHOLE_THEME\s*articleClass = ' theme-page'\s*ornament = 'general'/)
    expect(css).toMatch(/\.pp-screen \.leaf\.theme-page, :root:not\(\[data-theme='light'\]\) \.pp-screen \.leaf\.theme-page \{/)
    expect(css).toMatch(/\.pp-screen \.leaf\.theme-page > \.leaf-mark \{ display: none; \}/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/const l = \{ \.\.\.look\(ctx, record\), culture: 'general', enamel: NAVY, symbol: null, framed: true \}/)
  })

  it('draws the logo of the group of careers: in gold on the cover and on the sheet of a medal, in its colour otherwise, and loads it with the catalog', () => {
    const catalog = read('src/lib/catalog.ts')
    expect(catalog).toMatch(/badgeKey: badge\?\.key \?\? null/)
    expect(catalog).toMatch(/select\('key, image_path, group_id'\)/)
    const subtheme = pass.slice(pass.indexOf("} else if (spec.kind === 'subtheme')"), pass.indexOf("} else if (spec.kind === 'committee')"))
    expect(subtheme).toMatch(/<GroupLogo career=\{record\.career\} size=\{\d+\} gold=\{Boolean\(symbol\)\} \/>/)
    expect(read('src/components/GroupLogo.tsx')).toMatch(/<GroupSeal /) // the same seal as «Carreras y temáticas»
    expect(read('src/lib/passportPdf.ts')).toMatch(/groupLogoPiece\(ctx, career, 168, 158, 264, GOLD\)/) // and the gold one on the PDF cover, alone (no plate around it)
  })

  it('shows with their photo who is in the group, the committee and the generation, read from my_passport_people (migration 0072)', () => {
    expect(read('src/pages/MemberHome.tsx')).toMatch(/sb\.rpc\('my_passport_people'\)/)
    expect(read('src/pages/MemberHome.tsx')).toMatch(/people: people\.error \? \[\]/) // before the migration the passport still opens
    expect(pass).toMatch(/const passengers = \[me, \.\.\.mates\]/) // the boarding pass: the person first, then who is with them
    expect(pass).toMatch(/const team = lead \? \[me, \.\.\.leads, \.\.\.others\] : \[\.\.\.leads, me, \.\.\.others\]/) // the committee with the person among them
    expect(pass).toMatch(/kind: 'generation'/)
    // the same portraits on the three lists of the screen, and on the PDF
    for (const list of ['folk', 'team', 'passengers']) expect(pass, list).toMatch(new RegExp(`<PeoplePortraits\\s+people=\\{${list}\\}`))
    expect(read('src/lib/passportPdf.ts')).toContain('passengerCard(ctx, i, m,') // the group or the base is a boarding pass
    expect(read('src/lib/passportPdf.ts')).toContain('teamCard(ctx, i, person,') // the committee is a sheet of instant photos
    expect(read('src/lib/passportPdf.ts')).toContain('yearCard(ctx, i, m,') // the generation is a page of a yearbook: cards, not portraits
    expect(read('supabase/migrations/0072_gente_del_pasaporte.sql')).toMatch(/only security definer|security definer/i)
  })

  it('prints the foot of every PDF sheet inside its border and above the bottom strip', () => {
    const footer = read('src/lib/passportPdf.ts').match(/const \[first, second, number\] = look\.bare \? \[(\d+), (\d+), (\d+)\] : \[(\d+), (\d+), (\d+)\]/)!
    const [bare, withStrips] = [footer.slice(1, 4).map(Number), footer.slice(4, 7).map(Number)]
    expect(Math.max(...bare)).toBeLessThan(820) // the border
    expect(Math.max(...withStrips)).toBeLessThan(802) // the bottom strip
  })

  it('draws the group or the base as a golden boarding pass: the photo whole, the route and who goes on board, also in the PDF', () => {
    const css = read('src/index.css')
    expect(pass).toMatch(/<div className="gold-pass">/)
    expect(pass).toMatch(/role === 'base' \? 'Tripulación' : 'Pasajeros'/)
    expect(pass).toMatch(/passengers\.length <= 3 && m\.career && <small>\{shortCareer\(m\.career\)\}<\/small>/)
    expect(css).toMatch(/\.pass-photo img \{[^}]*object-fit: contain; \}/) // nobody of a group photo is left out
    expect(css).toMatch(/\.pass-window \{[^}]*aspect-ratio: var\(--ratio, 1\);/) // the frame takes the shape of the photo: no band around it
    expect(css).not.toMatch(/pass-photo-blur/)
    expect(pass).toMatch(/<div className="pass-window" style=\{\{ '--ratio': ratio \}/)
    expect(pass).not.toMatch(/pass-seat|pass-alone/) // no seat numbers and no «nobody else» line: the room is for the photo and the barcode
    expect(css).not.toMatch(/\.pass-bars \{[^}]*display: none/) // the barcode shows on every phone
    expect(css).toMatch(/\.team-page > \.gold-pass \{ flex: 0 1 auto; \}/) // it gives way on a short phone
    expect(read('src/lib/passportPdf.ts')).toContain('preserveAspectRatio="xMidYMid meet"')
    expect(read('src/lib/passportPdf.ts')).toContain("'PASE DORADO'")
  })

  it('who has no photo in the generation gets a tile in the colour of their career group, on the sheet, in their window and in the PDF', () => {
    const tile = read('src/components/CareerInitials.tsx')
    expect(tile).toMatch(/'--tile': grouped \? logo\.colour : fallback/) // a career in no group takes the colour of the generation
    expect(tile).toMatch(/<GroupSeal groupKey=\{logo\.key\}/)
    const pass = read('src/components/MemberPassport.tsx')
    expect(pass).toMatch(/<PeoplePortraits people=\{folk\} size="s" blank=\{blank\} onOpen=\{openPerson\('Tu generación', blank\)\} \/>/)
    expect(read('src/components/PeoplePortraits.tsx')).toMatch(/blank && !hasPhoto\(m\.photo_path\) \? blank\(m\)/)
    expect(read('src/components/PersonCard.tsx')).toMatch(/: blank \?\? <span/)
    expect(read('src/index.css')).toMatch(/\.career-initials b \{[^}]*font-size: 42cqw[^}]*text-shadow/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/: careerTile\(ctx, i, person\.career, initials, inner, tint\)/)
  })

  it('draws the generation as a page of a yearbook in the colour of its seal, with the nickname in the letters of the app', () => {
    const css = read('src/index.css')
    const pass = read('src/components/MemberPassport.tsx')
    expect(pass).toMatch(/articleStyle = \{ '--gen': tint, '--culture-ink': tint \}/)
    expect(pass).toMatch(/articleClass = ' yearbook'/)
    expect(pass).not.toContain('personas de tu generación') // the photos already say how many
    const name = css.split('\n').find((line) => line.startsWith('.pp-screen .leaf.yearbook .portraits strong {'))!
    expect(name).not.toMatch(/cursive|Great Vibes|font-family/)
    const frame = css.split('\n').find((line) => line.startsWith('.pp-screen .leaf.yearbook .portraits .portrait {'))!
    expect(frame).toContain('aspect-ratio: 1;') // the photos are saved square: any other frame cuts the head or the chin
    expect(read('src/lib/passportPdf.ts')).toContain('w: side, h: side }')
  })

  it('has a closing page for every induction, after its visas, in the booklet and in the PDF', () => {
    expect(pass).toMatch(/specs\.push\(\{ kind: 'closing', record \}\)/)
    expect(pass.indexOf("kind: 'visa', record, index: i")).toBeLessThan(pass.indexOf("kind: 'closing', record }"))
    expect(pass).toMatch(/Hasta la próxima/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/function closingPage\(/)
  })

  it('a photo never grows past its golden frame, every portrait is one size and two generation seals go side by side', () => {
    const css = read('src/index.css')
    for (const box of ['.person-photo', '.portrait-photo']) expect(css, box).toMatch(new RegExp(`\\${box} \\{ display: grid; grid-template: minmax\\(0, 1fr\\) / minmax\\(0, 1fr\\);`)) // a tall picture is cropped, not the frame
    expect(css).toMatch(/button\.ghost\.portrait-btn[^{]*\{ display: grid; grid-template-columns: minmax\(0, 1fr\);/) // without it a portrait with initials shrinks to its name
    expect(css).toMatch(/\.pp-screen \.year-disc > \.seal-btn \{ display: flex;/)
    expect(css).not.toMatch(/animation: stamp-ring [^;]* both;/) // the ring of ink does not show before the seal comes down
  })
  it('never shows a picture halfway: the seal waits for it and the big photo waits behind the small copy', () => {
    expect(read('src/components/MemberPassport.tsx')).toMatch(/<WhenPicturesReady urls=\{sealed\.flatMap/) // the stamp comes down with its whole picture
    expect(read('src/components/PersonCard.tsx')).toMatch(/isImageReady\(big\)\) \? big : small/) // a half-loaded photo left the golden frame empty at the bottom
    expect(read('src/components/PeoplePortraits.tsx')).toMatch(/<PhotoImg path=\{m\.photo_path\} eager \/>/)
    expect(read('src/index.css')).toMatch(/\.portrait-photo > \* \{ grid-area: 1 \/ 1; \}/) // the initials stay under the photo that is coming
  })
  it('a seal comes down on its sheet without lying over the photos', () => {
    const css = read('src/index.css')
    expect(css).toMatch(/\.closing-seal\) > \* \{ animation: seal-land /) // not the big press of the window, which starts at twice the size
    expect(css).toMatch(/@keyframes seal-land \{ 0% \{ opacity: 0; transform: translateY\(-8px\) scale\(1\.25\)/)
    expect(css).toMatch(/\.closing-seal\) \{ position: relative; z-index: 2; \}/) // painted above the photos, so the phone does not redraw them
  })
  it('strikes each new stamp with its own moment, once, and respects reduced motion', () => {
    expect(pass).toMatch(/isStampSeen\(s\.key\)/)
    expect(pass).toMatch(/markStampsSeen\(/)
    expect(pass).toMatch(/prefers-reduced-motion: reduce/)
    const css = read('src/index.css')
    expect(css).toMatch(/\.slot\.striking \.slot-btn > :first-child \{ animation: stamp-slam/)
    expect(css).toMatch(/@keyframes stamp-slam/)
    expect(css).toMatch(/\.slot\.striking, \.slot\.striking \.slot-btn > :first-child, \.slot\.striking::after[^{]*\{ animation: none; \}/)
  })

  it('the paper has texture and the pages stack, the text is justified and the sheets scroll only up and down', () => {
    const css = read('src/index.css')
    expect(css).toMatch(/url\(\/papel\.svg\)/)
    expect(css).toMatch(/\.pp-stage::before, \.pp-stage::after/) // the sheets underneath
    expect(css).toMatch(/\.pp-screen \.words-text[^{]*\{ text-align: justify;[^}]*hyphens: none/) // justified, but a word is never cut with a hyphen at the end of the line
    expect(css).toMatch(/\.pp-screen \.leaf-body \{ flex: 1 1 0; min-height: 0; overflow-y: auto; overflow-x: hidden;/) // the body scrolls, it never grows past the sheet
    expect(css).toMatch(/\.pp-index-body \{[^}]*overflow-x: hidden; overflow-y: auto;/) // the index is fixed: never sideways
    // and no row is wider than the phone: a long title goes to a second line instead of pushing its number out
    expect(css).toMatch(/\.pp-chapter ol \{[^}]*grid-template-columns: minmax\(0, 1fr\)/)
    expect(css).not.toMatch(/\.pp-entry-label \{[^}]*nowrap/)
    expect(css).toMatch(/\.pp-index \{[^}]*touch-action: pan-y;/)
  })

  it('the disc of the bar opens the window of the song: pause there, and the stub leads to Apple Music', () => {
    const win = read('src/components/SongWindow.tsx')
    expect(win).toMatch(/onClick=\{\(\) => toggleSong\(song\.preview\)\}/)
    expect(win).toMatch(/href=\{songLink\(song\)\} target="_blank" rel="noopener noreferrer" onClick=\{stopSong\}/)
    expect(read('src/components/SongPill.tsx')).toMatch(/aria-haspopup="dialog" onClick=\{onOpen\}/)
    expect(pass).toMatch(/shown !== null \|\| albumOpen \|\| songOpen\) return/) // one Escape never closes the window and the passport
  })

  it('the song is only a round button in the bar, present on every page and taking none of its space: no notice comes down', () => {
    const song = read('src/components/SongPill.tsx')
    for (const piece of ['song-chip', 'songProgress']) expect(song).toContain(piece)
    expect(song).not.toMatch(/song-toast|role="status"/)
    expect(pass).toMatch(/<div className="pp-bar-actions">\s*<SongPill song=\{person\.song\} onOpen=/) // in the bar, over every page
    expect(pass).not.toMatch(/SongPlayer/) // no longer a card in the identity page
    const css = read('src/index.css')
    expect(css).toMatch(/\.song-chip\.playing \.song-chip-disc \{ animation: song-spin/)
    expect(css).not.toMatch(/\.song-toast/)
  })

  it('the leaf has no page number of its own: the bar below already counts the pages', () => {
    expect(pass).not.toMatch(/className="page-no/)
    expect(pass).toMatch(/className="pp-count mono"/)
  })

  it('has an index that turns to any page, and the song has no volume slider', () => {
    expect(pass).toMatch(/<PassportIndex/)
    expect(pass).toMatch(/aria-label="Abrir el índice del pasaporte"/)
    expect(read('src/components/PassportIndex.tsx')).toMatch(/onClick=\{\(\) => onGo\(e\.page\)\}/)
    const song = read('src/components/SongPill.tsx')
    expect(song).not.toMatch(/type="range"|Volume2|song-volume/)
    expect(read('src/lib/songPlayer.ts')).not.toMatch(/setSongVolume|canSetVolume/)
    expect(read('src/index.css')).not.toMatch(/\.song-volume/)
  })

  it('a theme this version does not know (the next induction) gets a neutral page, never another theme\'s cultures', () => {
    const themes = read('src/lib/themes.ts')
    expect(themes).toMatch(/THEMES\[k\] \?\? \{ key: k, name: pretty\(k \|\| 'Temática'\), cultures: \[GENERAL\]/)
    expect(themes).toMatch(/\?\? t\.cultures\[0\]/)
  })
})

describe('the coordinator\'s list of inductors', () => {
  const page = read('src/pages/admin/Inductores.tsx')

  it('is in the preparation menu and routed', () => {
    expect(read('src/pages/admin/AdminNav.tsx')).toMatch(/to: '\/admin\/inductores', label: 'Inductores'/)
    expect(read('src/App.tsx')).toMatch(/path="inductores" element=\{<Inductores \/>\}/)
  })

  it('creates the logins through the server, asks before deleting, and never uses window.confirm', () => {
    expect(read('src/lib/inductors.ts')).toMatch(/createPassportUser\(/)
    expect(page).toMatch(/confirmDialog\(/)
    expect(page).not.toMatch(/window\.(confirm|prompt)/)
  })

  it('gives the Excel with the @ and the password back at the end, and again on demand', () => {
    const bulk = read('src/components/InductorsBulk.tsx')
    expect(bulk).toMatch(/downloadBlob\(await credentialsWorkbook\(credentials\), 'credenciales-inductores\.xlsx'\)/)
    expect(bulk).toMatch(/Descargar de nuevo/)
  })

  it('a login whose data is refused is removed (no orphan login)', () => {
    expect(read('src/lib/inductors.ts')).toMatch(/deleteUser\(id\)/)
  })

  it('changing the role clears the group and the base (a runner has a group, a base has a base)', () => {
    expect(page).toMatch(/update\(p, \{ role, team_id: null, base_id: null \}\)/)
  })

  it('tells the coordinator when migration 0023 is not applied yet', () => {
    expect(page).toMatch(/Falta aplicar la migración 0023/)
  })
})

describe('the migration', () => {
  const sql = read('supabase/migrations/0023_passports.sql')

  it('archives the stamps BEFORE the progress is reset: same event, alphabetical order of the triggers', () => {
    expect('events_archive_stamps' < 'events_reset_on_deactivate').toBe(true)
    expect(sql).toMatch(/create trigger events_archive_stamps after update of is_active on public\.events/)
  })

  it('does not touch the enum of roles (a new value cannot be used in the same script) nor the profiles table', () => {
    expect(sql).not.toMatch(/alter type/i)
    expect(sql).not.toMatch(/alter table public\.profiles/i)
  })

  it('every new table has row level security', () => {
    for (const t of ['terms', 'passports', 'passport_records', 'passport_stamps']) {
      expect(sql).toMatch(new RegExp(`alter table public\\.${t}\\s+enable row level security`))
    }
  })

  it('the internal functions are not callable by the users; the two the passport needs are', () => {
    for (const f of ['archive_event_stamps(uuid)', 'events_archive_stamps()', 'validate_passport_record()', 'events_default_term()']) {
      expect(sql).toContain(`revoke all on function public.${f} from public, anon, authenticated`)
    }
    for (const f of ['my_passport_context()', 'my_live_stamps()']) expect(sql).toContain(`grant execute on function public.${f} to authenticated`)
  })
})

describe('the identity of the passport (migration 0024)', () => {
  const sql = read('supabase/migrations/0024_passport_identity.sql')

  it('lets a person update only their own passport row, and the trigger limits it to nickname and symbol', () => {
    expect(sql).toMatch(/create policy passports_self_update on public\.passports for update to authenticated\s+using \(id = auth\.uid\(\)\) with check \(id = auth\.uid\(\)\)/)
    expect(sql).toMatch(/auth\.uid\(\) is not null and not public\.is_admin\(\)/) // the server (no user) and the coordinator may change anything
    for (const column of ['username', 'full_name', 'photo_path', 'generation', 'joined_term']) expect(sql).toContain(`new.${column} is distinct from old.${column}`)
    expect(sql).not.toMatch(/new\.(nickname|symbol)/) // those two are the person's
  })

  it('a committee may have several coordinators: 0026 drops the unique index of 0024', () => {
    expect(read('supabase/migrations/0026_committee_coordinators.sql')).toMatch(/drop index if exists public\.passport_records_committee_lead/)
  })

  it('the app keeps working before it is applied: every query that asks for the new columns retries without them', () => {
    expect(read('src/pages/MemberHome.tsx')).toMatch(/if \(missingColumn\(p\.error\) \|\| missingColumn\(r\.error\)\) \[p, r\] = await read\(0\)/)
    expect(read('src/pages/MemberHome.tsx')).toMatch(/\[p, r\] = await read\(1\)/) // without the extra committees of 0027
    expect(read('src/pages/admin/Inductores.tsx')).toMatch(/const without = missingColumn\(p\.error\) \|\| missingColumn\(r\.error\)/)
    expect(read('src/pages/admin/Inductores.tsx')).toMatch(/0027_more_committees\.sql/)
    expect(read('src/pages/admin/Inductores.tsx')).toMatch(/Falta aplicar la migración <span className="mono">0024_passport_identity\.sql<\/span>/)
  })
})

describe('Mi perfil, the password and the @', () => {
  const profile = read('src/components/MemberProfile.tsx')
  const home = read('src/pages/MemberHome.tsx')
  const api = read('api/account.ts')

  it('asks for the current password to change the @ or the password, and checks the two new ones match', () => {
    expect(profile).toMatch(/disabled=\{busy \|\| !usernameOk \|\| !userPassword\}/)
    expect(profile).toMatch(/disabled=\{busy \|\| !current \|\| next\.length < 8 \|\| !again\}/)
    expect(profile).toMatch(/Las dos contraseñas nuevas no coinciden/)
    expect(home).toMatch(/updateAccount\(\{ current_password: currentPassword, username \}\)/)
  })

  it('the server checks the current password with the PUBLIC key and only serves logins that have a passport', () => {
    expect(api).toMatch(/process\.env\.VITE_SUPABASE_ANON_KEY/)
    expect(api).toMatch(/signInWithPassword/)
    expect(api).toMatch(/from\('passports'\)\.select\('id, username, photo_path'\)/)
    expect(read('.env.example')).toContain('VITE_SUPABASE_ANON_KEY')
  })

  it('lets the person change their own photo through the server, framing it first, and shows the eye on every password', () => {
    expect(profile).toMatch(/<PhotoCropDialog file=\{cropping\}/)
    expect(profile).toMatch(/className="account-photo"/) // the golden circle around the photo
    expect(profile.match(/<PasswordInput /g)).toHaveLength(4)
    expect(profile).not.toMatch(/type="password"/)
    expect(read('src/components/PasswordInput.tsx')).toMatch(/Mostrar contraseña/)
    expect(home).toMatch(/await updatePhoto\(file\)\s*await supabase!\.auth\.refreshSession\(\)/) // the top bar shows the new one
  })

  it('does not edit the nickname or the symbol (they are set once, by the coordinator) and never writes to the passport row', () => {
    expect(profile).not.toMatch(/nickname|symbol|SYMBOLS/i)
    expect(home).not.toMatch(/saveAlias|update\(alias\)|from\('passports'\)\.update/)
    expect(profile).not.toMatch(/supabase/)
  })

  it('the PDF is built on demand, never in the first load of the app', () => {
    expect(home).toMatch(/import\('\.\.\/lib\/passportPdf'\)/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/import\('react-dom\/server'\)/)
    expect(read('vite.config.ts')).toMatch(/globIgnores:[^\n]*passportPdf-[^\n]*server\.browser-/)
  })

  it('the page has the two tabs and keeps the passport mounted while the profile is open', () => {
    const page = read('src/components/MemberPage.tsx')
    expect(page).toMatch(/id: 'pasaporte'[\s\S]*id: 'perfil'/)
    expect(page).toMatch(/<div className="member-view" hidden=\{tab !== 'pasaporte'\}>/)
  })
})

describe('the stamps of the passport', () => {
  it('the mark of a culture is drawn from places and never from the figures of the base stamps', () => {
    const emblem = read('src/components/CultureEmblem.tsx')
    for (const place of ['Drakkar', 'Templo', 'Piramide', 'Pagoda', 'Piramides']) expect(emblem).toContain(`function ${place}(`)
    for (const figure of ['Mjolnir', 'Medusa', 'Dragon', 'OjoDeHorus', 'PiedraDelSol']) expect(emblem).not.toContain(`function ${figure}(`)
  })

  it('the committees show their logo: golden for who coordinates the committee, in its colour for everyone else (in the booklet and in the PDF)', () => {
    const page = read('src/components/MemberPassport.tsx')
    expect(page).toMatch(/<CommitteeLogo committee=\{committee\.key\} gold=\{lead\}/)
    expect(page).toMatch(/<CommitteeLogo committee=\{c\.key\} gold=\{lead\} size=\{220\}/) // the window of a stamp
    const pdf = read('src/lib/passportPdf.ts')
    expect(pdf).toMatch(/logoImage\(ctx, committee\.key, lead,/)
    expect(pdf).toMatch(/loadLogos\(data\)/)
    expect(read('src/index.css')).toMatch(/--foil-a: #a47c28; --foil-b: #f7de8f; --foil-c: #b98b30; --foil-d: #f4d575;/)
  })

  it('the collection of committee stamps: gold where the person coordinated, on the screen and in the PDF, and it is stamped as it appears', () => {
    const page = read('src/components/MemberPassport.tsx')
    expect(page).toMatch(/medal: \{ foil: \['var\(--foil-a\)'/)
    expect(page).toMatch(/<CommitteeStamps sheet=\{stampSheetsOf\(data\.records\)\[spec\.index\]\} palette=\{STAMP_SCREEN\} art=\{stampArtOf\} onOpen=\{openCommittee\}/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/medal: \{ foil: \['#a47c28'/)
    const css = read('src/index.css')
    expect(css.match(/--stamp-gold: #[0-9a-f]{6};/g)).toHaveLength(2) // both themes
    expect(css).toMatch(/\.pp-screen \.pp-stamp \{[^}]*animation: seal-land/)
  })

  it('the sheet that reveals the committee is all in its colour (black and gold for who coordinated it) and its story opens from the logo', () => {
    const page = read('src/components/MemberPassport.tsx')
    expect(page).toMatch(/articleClass = ` committee-colour\$\{lead \? ' lead' : ''\}`/)
    expect(page).toMatch(/onClick=\{\(\) => openCommittee\(committee, lead\)\}/)
    const css = read('src/index.css')
    expect(css).toMatch(/\.pp-screen \.leaf\.committee-colour\.lead/)
    expect(css).toMatch(/--deep: oklch\(from var\(--committee\) min\(l, \.5\) c h\)/) // a light colour still reads under white letters
  })

  it('a real passport has pages left: empty visa pages in every induction and blank pages for the next ones', () => {
    expect(read('src/components/MemberPassport.tsx')).toMatch(/export const MIN_VISA_PAGES = 2/)
    expect(read('src/components/MemberPassport.tsx')).toMatch(/export const BLANK_PAGES = 2/)
  })
})

describe('docs', () => {
  it('the wiki explains the passport where each piece of information lives', () => {
    expect(read('docs/wiki/Pantallas.md')).toMatch(/Inductores/)
    expect(read('docs/wiki/Pantallas.md')).toMatch(/Pasaporte personal/)
    expect(read('docs/wiki/Roles-y-permisos.md')).toMatch(/pasaporte personal/i)
    expect(read('docs/wiki/Modelo-de-datos.md')).toMatch(/passport_records/)
  })
})

describe('inductions and double program (0044)', () => {
  it('the passport reads the count, the other career and the disabled inductions apart, so it opens before the migration is applied', () => {
    const home = read('src/pages/MemberHome.tsx')
    expect(home).toMatch(/from\('passport_inductions'\)/)
    expect(home).toMatch(/'song, career, second_career', 'song, career', 'song'/)
    expect(home).toMatch(/!disabled\.has\(x\.id\)/) // an induction where they were disabled has no pages
    // none of those columns is in the main queries: before 0044 they would fail and drop the committees
    expect(home).not.toMatch(/extra_leads, disabled|disabled, terms/)
  })
  it('the identity page shows the count and both medals, and the PDF the same', () => {
    const page = read('src/components/MemberPassport.tsx')
    expect(page).toMatch(/medalsOf\(career, data\.person\.second_career\)/) // both medals share the sheet of the insignias
    expect(page).toMatch(/specs\.push\(\{ kind: 'insignias', medals \}\)/)
    expect(page).toMatch(/<dt>Inducciones<\/dt>/)
    const pdf = read('src/lib/passportPdf.ts')
    expect(pdf).toMatch(/medalSheetsOf\(ctx\.data\)/)
    expect(pdf).toMatch(/function insigniasPage\(/)
    expect(pdf).toMatch(/function generationPage\(/)
    expect(pdf).toMatch(/'INDUCCIONES'/)
  })
  it('the coordi disables a person only inside a carrera, and the count is not computed in the browser', () => {
    expect(read('src/pages/admin/Inductores.tsx')).toMatch(/onToggleDisabled=\{onToggleDisabled\}/)
    expect(read('src/pages/admin/CarreraInductoresView.tsx')).toMatch(/\$\{r\.disabled \? 'Habilitar' : 'Deshabilitar'\} a \$\{alias\} en la carrera/)
    expect(read('src/lib/inductors.ts')).not.toMatch(/\.filter\([^)]*disabled/)
  })

describe('the seal of the theme Mitologías (the picture of the five cultures)', () => {
  it('is the coordinator drawing already in gold, keeps its own colours, and the PDF embeds the picture before drawing', () => {
    const seal = read('src/components/MythologySeal.tsx')
    expect(seal).toContain("MYTHOLOGY_SEAL_FILE = 'mitologias-oro.webp'")
    expect(seal).toMatch(/file = MYTHOLOGY_SEAL_FILE \}/) // the picture of the theme unless a subtheme asks for its own
    expect(seal).toMatch(/<image href=\{assetUrl\(file\)\}/)
    for (const file of ['src/components/MemberPassport.tsx', 'src/lib/passportPdf.ts']) expect(read(file), file).not.toMatch(/MythologySeal[^\n]{0,40}color/)
    expect(fs.existsSync(rootPath('public/sellos/mitologias-oro.webp'))).toBe(true)
    expect(read('src/lib/passportPdf.ts')).toMatch(/files\.push\(MYTHOLOGY_SEAL_FILE\)/)
  })

  it('the seal of a subtheme is shown through SubthemeSeal everywhere (passport, PDF, panel), a seal of the carrera first, and the PDF embeds its medal', () => {
    expect(read('src/components/Seals.tsx')).toMatch(/if \(!file \|\| sealOverride\(eventOfTheme\(props\.theme\), 'subtheme', props\.culture\)\) return <CultureSeal \{\.\.\.props\} \/>/)
    expect(read('src/components/MemberPassport.tsx')).toMatch(/<SubthemeSeal culture=\{culture\.key\}/)
    expect(read('src/components/ElementSeal.tsx')).toMatch(/<SubthemeSeal culture=\{e\.ref\}/)
    expect(read('src/pages/admin/CarreraTematica.tsx')).toMatch(/<SubthemeSeal culture=\{s\.key\}/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/createElement\(SubthemeSeal,/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/if \(medal\) files\.push\(medal\)/)
  })

  it('«Tu subtemática» says nothing twice: the medal, then the logo and the name of the group in gold, with no myth line, label or sentence', () => {
    const screen = read('src/components/MemberPassport.tsx')
    expect(screen).toMatch(/<GroupLogo career=\{record\.career\} size=\{104\} gold=\{Boolean\(symbol\)\} \/>/)
    for (const source of [screen, read('src/lib/passportPdf.ts')]) {
      expect(source).not.toMatch(/Con tu grupo te tocó|Tu grupo de carrera<|TU GRUPO DE CARRERA/)
    }
    expect(screen).not.toMatch(/\{culture\.myth\}\./)
  })

  it('«Tu subtemática» of a medal hangs in a banner of the colour of the subtheme over the navy, with the career on a plate, also in the PDF', () => {
    expect(read('src/components/MemberPassport.tsx')).toMatch(/content = symbol \? <div className="pp-banner">\{sheet\}<\/div> : sheet/)
    const css = read('src/index.css')
    expect(css).toMatch(/\.pp-banner::after \{[^}]*var\(--enamel-a\), var\(--enamel-b\)/)
    expect(css).toMatch(/\.leaf\.subtheme-leaf \.pp-career \{ flex: none; flex-direction: row;/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/fill="url\(#banner\)"/)
  })

  it('the sheets of a subtheme with a medal carry its symbol as watermark, on the screen and in the PDF', () => {
    expect(read('src/components/MemberPassport.tsx')).toMatch(/symbol = subthemeSymbolFile\(record\.term\.theme, culture\.key\)/)
    expect(read('src/lib/passportPdf.ts')).toMatch(/if \(symbol\) files\.push\(symbol\)/)
    for (const key of ['nordica', 'griega', 'mexicana', 'china', 'egipcia']) {
      expect(fs.existsSync(rootPath(`public/sellos/subtemas/simbolo-${key}.webp`)), key).toBe(true)
    }
  })
})
})

describe('the cover of an induction', () => {
  it('says the role and not the career, on the screen and in the PDF', () => {
    const read = (file: string) => fs.readFileSync(file, 'utf8')
    expect(read('src/lib/passports.ts')).toContain("runner: 'Corredor', base: 'Base', coordinator: 'Coordinador'")
    expect(read('src/components/MemberPassport.tsx')).toContain('<p className="theme-role mono">{PASSPORT_COVER_ROLE[role]}</p>')
    expect(read('src/lib/passportPdf.ts')).toContain('PASSPORT_COVER_ROLE[record.role].toUpperCase()')
    expect(read('src/index.css')).toMatch(/\.pp-screen \.theme-cover \{[^}]*container-type: size; \}/) // and it fits a short phone: the medal gives way
    expect(read('src/index.css')).toMatch(/\.pp-screen \.theme-cover \{[^}]*overflow: hidden;/) // the sheet never scrolls, whatever the phone
  })
})

describe('the letters are closed envelopes', () => {
  const read = (file: string) => fs.readFileSync(file, 'utf8')

  it('says on the sheet who it is for and from whom, never what it says', () => {
    const envelope = read('src/components/LetterEnvelope.tsx')
    expect(envelope).not.toMatch(/message/)
    const booklet = read('src/components/MemberPassport.tsx')
    expect(booklet).toMatch(/<LetterEnvelope [^>]*waiting=\{written \? null : emptyLetter\(kind, spec\.letter\.author\)\}/)
    expect(booklet.match(/written\.message/g)).toHaveLength(1) // only what is read once the envelope is open
    expect(booklet).toMatch(/<LetterReader [^>]*message=\{written\.message\}/)
  })

  it('shows where it comes from: a committee with its ribbon and logo, the career with its frame and the symbol of the subtheme', () => {
    const envelope = read('src/components/LetterEnvelope.tsx')
    expect(envelope).toMatch(/dress\?\.name \?\?/) // on top only its name
    expect(envelope).toMatch(/dress\?\.kind === 'committee' && <span className="env-ribbon"/)
    expect(envelope).toMatch(/dress\?\.kind === 'career' && <span className="env-frame"/)
    const booklet = read('src/components/MemberPassport.tsx')
    expect(booklet).toMatch(/kind: 'committee', name: host\.name/)
    expect(booklet).toMatch(/kind: 'career', name: group/)
    expect(booklet).toMatch(/<CommitteeLogo committee=\{host\.key\} gold=\{[^}]*\.lead\)\}/) // golden for who coordinates it
  })

  it('the letter of everybody (the coordis and the inductors) goes in the champagne envelope with its laurel', () => {
    expect(read('src/components/MemberPassport.tsx')).toMatch(/const ofAll = kind === 'coordis' \|\| kind === 'from_inductors'[\s\S]*gala=\{ofAll\}/)
    expect(read('src/components/LetterEnvelope.tsx')).toMatch(/gala && \([\s\S]*env-laurel[\s\S]*<Laurel \/>/)
    expect(read('src/index.css')).toMatch(/\.envelope-wrap\.gala \.env-flap path\.env-foil \{ fill: none;/)
  })

  it('opens with Escape closing the letter first, and the arrows not turning the page under it', () => {
    expect(read('src/components/MemberPassport.tsx')).toMatch(/if \(reading \|\| writing\) \{[^}]*if \(e\.key !== 'Escape'\) return\s*setReading\(false\)\s*setWriting\(false\)/)
  })
})

