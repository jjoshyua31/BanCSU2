import { createClient } from '@supabase/supabase-js'

// A short-lived, tab-specific OAuth exchange. BanCSU keeps its own API session.
export function googleClient() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('Google registration is not configured.')
  return createClient(url, key, { auth: {
    flowType: 'pkce', storage: sessionStorage, storageKey: 'bancsu-google',
    detectSessionInUrl: false, autoRefreshToken: false,
  } })
}
