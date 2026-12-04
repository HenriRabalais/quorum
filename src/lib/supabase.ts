import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  throw new Error('Missing Supabase keys: copy .env.example to .env.local and fill it in.')
}

export const supabase = createClient(url, key)
export const MEDIA_BUCKET = 'report-media'
