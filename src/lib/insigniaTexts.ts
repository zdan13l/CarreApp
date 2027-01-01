import { careerKey, type CareerKey } from '../components/CareerEmblem'
import { badgeText, paragraphsOf } from './badgeTexts'

// What the insignia of a career says when the person opens it in the passport: what it is to be an engineer of that career and what it is to be an
// engineer in general. The coordinator can write another text for each insignia (Insignias, migration 0073); without one the app brings these.
// The medal they come from, the Cruz San Pedro Claver, is explained ONCE, on its own sheet (`CRUZ_TEXT`), not in each insignia.
export const ENGINEER_TEXT =
  'Hacer ingeniería es usar el conocimiento para resolver problemas reales y mejorar la vida de las personas: primero se entiende a quien se va a servir y después se construye.'

export const CAREER_TEXT: Record<CareerKey, string> = {
  sistemas: 'Tu ingeniería es la de sistemas: conviertes ideas en software, datos y plataformas que hacen la vida de otros más simple. Detrás de cada línea de código hay una persona a quien servir.',
  tronicas: 'Tu ingeniería es la de las trónicas: unes electrónica, redes y máquinas para que lo físico y lo digital se hablen. Tu circuito no conecta solo componentes, conecta personas.',
  industrial: 'Tu ingeniería es la industrial: logras que las personas, los procesos y los recursos trabajen mejor juntos, con una mano que construye y otra que mide. Mejorar un sistema es cuidar a quienes dependen de él.',
  biomec: 'Tu ingeniería es la de la vida y del movimiento: llevas la técnica hasta el cuerpo, la salud y las máquinas que nos mueven. De una semilla de ciencia nace un cuidado concreto.',
  civil: 'Tu ingeniería es la civil: levantas los puentes, las calles y los edificios que unen lugares y gente. Construyes la base sobre la que otros caminan, estudian y se encuentran.',
  general: 'Tu ingeniería es javeriana: aplicas la ciencia para resolver problemas reales con y para los demás.',
}

export const OTHER_CAREER_TEXT =
  'Tu otra carrera también te hace javeriano: es otro camino para entender el mundo y servirlo. Lo que aprendes en ella no se queda contigo, se pone al servicio de los demás.'

/** The name an insignia is conferred to: the first name and the first surname ("Daniel Arturo Rodríguez Peña" → "Daniel Rodríguez"). */
export function diplomaName(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  const surname = words.length >= 4 ? words[2] : words.length >= 2 ? words[words.length - 1] : ''
  return [words[0] ?? '', surname].filter(Boolean).join(' ')
}

/** The Cruz San Pedro Claver: what it is and what it means in the Javeriana community. It has its own sheet in the passport (once for everybody). */
export const CRUZ_TEXT: string[] = [
  'La Cruz San Pedro Claver es una de las distinciones más altas de la Javeriana. Cada año, hacia la fiesta del santo, se entrega a un estudiante de cada carrera de pregrado por sus calidades humanas y su compromiso con los ideales javerianos.',
  'Lleva el nombre del jesuita que acompañó a las personas esclavizadas en Cartagena: su nombre va en un lado de la medalla y el escudo de la Universidad, en el otro.',
  'Tu insignia se inspira en ella: ocho brazos abiertos, como un sol que se reparte, y una cinta con los colores de la Universidad. En la comunidad javeriana, llevarla es recordar que el saber vale por lo que se pone al servicio de otros.',
]

/** The text the app brings for an insignia, as the paragraphs it shows (what the coordinator starts from when they edit it). */
export function defaultInsigniaParagraphs(key: CareerKey, other = false): string[] {
  if (other && key === 'general') return [OTHER_CAREER_TEXT]
  return [CAREER_TEXT[key], ENGINEER_TEXT]
}

/** The text of the insignia of a career (by its name), in paragraphs: the one the coordinator wrote, or the one of the app. */
export function insigniaText(career: string, other = false): { paragraphs: string[]; custom: boolean } {
  const key = careerKey(career)
  const written = badgeText(key)
  if (written) {
    const paragraphs = paragraphsOf(written)
    if (paragraphs.length) return { paragraphs, custom: true }
  }
  return { paragraphs: defaultInsigniaParagraphs(key, other), custom: false }
}
