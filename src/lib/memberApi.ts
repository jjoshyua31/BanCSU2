import { googleClient } from './supabase'

export type Member = {
  fullName: string
  email: string
  role: string
  status: string
  account: { accountNumber: string, balance: number } | null
}
export type Session = { user: Member, token: string }
type Result = Session | { status: 'pending', fullName: string, email: string }
export const intentKey = 'bancsu-google-action'
export const sessionKey = 'bancsu-api-token'

function endpoint() {
  const base = String(import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001/api' : '')).replace(/\/+$/, '')
  if (!base || (!import.meta.env.DEV && !base.startsWith('https://') && base !== '/api'))
    throw new Error('Set VITE_API_URL to your NestJS HTTPS address including /api.')
  return base
}

export async function api<T>(path: string, data?: object, token?: string, method?: 'PATCH'): Promise<T> {
  const response = await fetch(endpoint() + path, {
    method: method ?? (data ? 'POST' : 'GET'), cache: 'no-store', redirect: 'error',
    headers: {
      ...(data ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  })
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new Error('Check the NestJS address and /api prefix.')
  const result = await response.json()
  if (!response.ok) {
    if (response.status === 401 && token && sessionStorage.getItem(sessionKey) === token) sessionStorage.removeItem(sessionKey)
    throw new Error([result.message || 'Request failed.'].flat().join(' '))
  }
  return result
}

export async function beginGoogle(intent: 'register' | 'login') {
  endpoint()
  sessionStorage.removeItem(sessionKey)
  sessionStorage.setItem(intentKey, intent)
  const { error } = await googleClient().auth.signInWithOAuth({
    provider: 'google', options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } },
  })
  if (error) throw error
}

export async function finishGoogle(code: string) {
  const intent = sessionStorage.getItem(intentKey)
  sessionStorage.removeItem(intentKey)
  if (!code || (intent !== 'login' && intent !== 'register')) throw new Error('Google sign-in was cancelled or expired. Please try again.')
  const client = googleClient()
  const { data, error } = await client.auth.exchangeCodeForSession(code)
  if (error || !data.session) throw new Error('Google verification failed. Start again in this tab.')
  try {
    return await api<Result>('/auth/google', { intent, accessToken: data.session.access_token })
  } finally {
    await client.auth.signOut({ scope: 'local' }).catch(() => undefined)
    sessionStorage.removeItem('bancsu-google')
  }
}
