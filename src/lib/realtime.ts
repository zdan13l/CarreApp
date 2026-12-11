import { useEffect, useRef } from 'react'
import { supabase } from './supabase'

// Calls `reload` whenever one of the tables changes in the database (Supabase Realtime).
// Bursts of events (e.g. 3 scores inserted together) are merged into a single reload.
// `jitterMs` spreads the reload of many phones over a random delay, so one change does not hit the
// database from every phone at the same instant.
// A table can come with a `filter` (PostgREST style: `team_a=eq.<id>`): the server then only sends the changes of the rows that match, which is what keeps
// 56 phones from receiving every change of every cruce. A filter takes ONE column, so a row followed by two columns (a cruce has team_a and team_b) takes
// one entry per column. Filters only compare the NEW row, so they suit columns that never change; deletes are not delivered by a filter (the 20 s refresh covers them).
export type RealtimeTable = string | { table: string; filter: string }

export function useRealtimeReload(tables: RealtimeTable[], reload: () => void | Promise<void>, jitterMs = 0) {
  const reloadRef = useRef(reload)
  useEffect(() => {
    reloadRef.current = reload
  })

  const key = JSON.stringify(tables)
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let timer: ReturnType<typeof setTimeout> | undefined
    const trigger = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void reloadRef.current(), 250 + Math.random() * jitterMs)
    }
    let channel = client.channel(`rt-${crypto.randomUUID()}`)
    for (const spec of JSON.parse(key) as RealtimeTable[]) {
      const { table, filter } = typeof spec === 'string' ? { table: spec, filter: undefined } : spec
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table, ...(filter ? { filter } : {}) }, trigger)
    }
    channel.subscribe()

    // Safety net: phones (especially iPhone PWAs) suspend the connection when the screen locks,
    // so also refresh when the app comes back to the foreground and every 20 s while it is visible.
    const onVisible = () => {
      if (document.visibilityState === 'visible') trigger()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', trigger)
    const poll = setInterval(onVisible, 20000)

    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', trigger)
      clearInterval(poll)
      clearTimeout(timer)
      void client.removeChannel(channel)
    }
  }, [key])
}
