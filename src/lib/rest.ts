// Rest rounds (0067): in every base of a rest round there is no barra and no minigame, only the question, and that one point
// finishes the cruce. The round numbers live in events.rest_rounds; the database is what enforces it.
import { SCORE_ITEMS, type ScoreItem } from '../types'
import { supabase } from './supabase'

/** What is played and scored in a cruce. */
export const itemsOf = (rest: boolean): ScoreItem[] => (rest ? ['pregunta'] : SCORE_ITEMS)

/** The rest rounds of a carrera; null while migration 0067 is not applied (then there is no such thing as a rest). */
export async function loadRestRounds(eventId: string): Promise<number[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('events').select('rest_rounds').eq('id', eventId).maybeSingle()
  return error ? null : ((data?.rest_rounds as number[] | undefined) ?? [])
}
