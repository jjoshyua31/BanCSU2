import { createClient } from '@supabase/supabase-js'
import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'

export async function googleProfile(token: string) {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new ServiceUnavailableException('Google registration is not configured.')
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await client.auth.getUser(token)
  const user = data.user
  const invalid = () => new UnauthorizedException('Sign in with a verified Google account.')
  if (error || !user?.email_confirmed_at || !user.email) throw invalid()
  // Only inspect claims after Supabase has authenticated this exact token.
  let claims
  try { claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) }
  catch { throw invalid() }
  if (claims?.sub !== user.id || !Array.isArray(claims.amr) ||
      !claims.amr.some((a: {method?: string}) => a?.method === 'oauth') ||
      user.app_metadata.provider !== 'google') throw invalid()
  const email = user.email.trim().toLowerCase()
  const identity = user.identities?.find(i => i.provider === 'google')?.identity_data
  if (identity?.email_verified !== true || String(identity.email).toLowerCase() !== email) throw invalid()
  const name = String(identity.full_name || identity.name || email.split('@')[0]).trim().slice(0,100)
  return { uid: user.id, email, name: name || email.split('@')[0] }
}
