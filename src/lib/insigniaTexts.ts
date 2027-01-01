// The words of the sheet of the insignias: one sheet with the medals of the person and, behind a card, the story of the medal they come from, the
// Cruz San Pedro Claver. The medals of the careers carry no text of their own.

/** The name the sheet is conferred to: the first name and the first surname ("Daniel Arturo Rodríguez Peña" → "Daniel Rodríguez"). */
export function diplomaName(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  const surname = words.length >= 4 ? words[2] : words.length >= 2 ? words[words.length - 1] : ''
  return [words[0] ?? '', surname].filter(Boolean).join(' ')
}

/** The Cruz San Pedro Claver: what it is and what it means in the Javeriana community (the words the coordinator gave, as they are). */
export const CRUZ_TEXT: string[] = [
  'Es una de las distinciones más importantes que otorga la Pontificia Universidad Javeriana. Cada año, en el marco de la celebración de la fiesta de San Pedro Claver, se concede a un estudiante de cada carrera de pregrado, en reconocimiento a sus cualidades humanas y a su compromiso con los ideales javerianos.',
  'Esta distinción lleva el nombre del jesuita que dedicó su vida a acompañar y defender a las personas esclavizadas en Cartagena. Su legado inspira tu insignia, que representa un principio fundamental de la comunidad javeriana, el conocimiento cobra verdadero sentido cuando se pone al servicio de los demás.',
]
