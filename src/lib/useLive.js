// useLiveShared — fetch a shared collection once, then stay current via
// Supabase realtime (postgres_changes on the table).

import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { db } from './db'

export function useLiveShared(tableName, options = {}) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(options)

  useEffect(() => {
    let alive = true
    setLoading(true)

    const load = async () => {
      try {
        const rows = await db.selectShared(tableName, options.filters || {}, options)
        if (alive) {
          setData(rows)
          setLoading(false)
        }
      } catch {
        if (alive) setLoading(false)
      }
    }

    load()

    const channel = supabase
      .channel(`live-${tableName}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: tableName }, () => load())
      .subscribe()

    return () => {
      alive = false
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableName, key])

  return { data, loading }
}
