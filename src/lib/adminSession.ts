import { useMemberStore } from '@/stores/member'
import { shallowRef } from 'vue'
import { api, sessionKey, type Member } from './memberApi'

export const administrator = shallowRef<Member | null>(null)
export function clearSession() {
  useMemberStore().reset()
  administrator.value = null
  sessionStorage.removeItem(sessionKey)
}
export async function verifyAdmin() {
  const token = sessionStorage.getItem(sessionKey)
  if (!token) { administrator.value = null; return false }
  const user = await api<Member>('/auth/me', undefined, token)
  if (sessionStorage.getItem(sessionKey) !== token) return false
  administrator.value = user.role === 'admin' && user.status === 'active' ? user : null
  return !!administrator.value
}
export async function adminApi<T>(path: string, body?: object, method?: 'PATCH') {
  const token = sessionStorage.getItem(sessionKey)
  if (!token || !administrator.value) throw new Error('Please sign in as an administrator.')
  try {
    const result = await api<T>('/admin/' + path, body, token, method)
    if (sessionStorage.getItem(sessionKey) !== token) throw new Error('Session changed. Sign in again.')
    return result
  } catch (e) {
    if (!sessionStorage.getItem(sessionKey)) {
      clearSession()
      window.location.replace('/admin/login?expired=1')
    }
    throw e
  }
}
