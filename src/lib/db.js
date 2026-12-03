// db — shared (cross-user, public) collections on Supabase.
// Records come back flattened: { id, createdAt, updatedAt, ...fields }.

import { supabase } from './supabase'

function rowToRecord(row) {
  if (!row) return null
  return { id: row.id, createdAt: row.created_at, updatedAt: row.updated_at, ...(row.data || {}) }
}

function orderColumn(order) {
  const field = (order || '-createdAt').replace(/^-/, '')
  if (field === 'createdAt') return 'created_at'
  if (field === 'updatedAt') return 'updated_at'
  return `data->>${field}`
}

export const db = {
  async selectShared(tableName, filters = {}, options = {}) {
    let q = supabase.from(tableName).select('*')
    for (const [k, v] of Object.entries(filters || {})) {
      q = q.eq(`data->>${k}`, v)
    }
    const ascending = !(options.order || '').startsWith('-')
    q = q.order(orderColumn(options.order), { ascending })
    q = q.limit(options.limit ?? 200)
    const { data, error } = await q
    if (error) throw error
    return (data || []).map(rowToRecord)
  },

  async insertShared(tableName, data) {
    const { data: row, error } = await supabase
      .from(tableName)
      .insert({ data })
      .select()
      .single()
    if (error) throw error
    return rowToRecord(row)
  },

  async updateShared(tableName, id, patch) {
    const { data: rows, error: readErr } = await supabase
      .from(tableName)
      .select('data')
      .eq('id', id)
      .limit(1)
    if (readErr) throw readErr
    const merged = { ...(rows?.[0]?.data || {}), ...patch }
    const { data: row, error } = await supabase
      .from(tableName)
      .update({ data: merged, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return rowToRecord(row)
  },

  async deleteShared(tableName, id) {
    const { error } = await supabase.from(tableName).delete().eq('id', id)
    if (error) throw error
    return true
  },
}
