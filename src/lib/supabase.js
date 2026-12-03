import { createClient } from '@supabase/supabase-js'

// Fayed Plus backend — the app's own Supabase project (free tier).
// The publishable key is safe to ship in the browser; access is governed by
// the project's Row Level Security policies.
export const SUPABASE_URL = 'https://kvzkmigfjpkyeyfaocpv.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_jXZbbn-mdxF96uDI6R_bmw_yGwyah6S'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
