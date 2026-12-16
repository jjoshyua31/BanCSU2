import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, sessionKey, type Member } from '@/lib/memberApi'

type Profile = Member & { id: number; orgName?: string; phone?: string }
type Entry = { id: number; type: string; reference: string; note: string | null; createdAt: string; amount: number; counterpartyName?: string }
type Request = { id: number; kind: string; status: string; amount: number; createdAt: string }
export type LoanRecord = { id:number; principal:number; amountPaid:number; remaining:number; totalDue:number; termMonths:number; purpose:string; status:string; createdAt:string }
const types: Record<string,string> = {
  deposit:'Deposit', withdrawal:'Withdrawal', transfer_in:'Transfer received',
  transfer_out:'Transfer sent', loan_disbursement:'Loan disbursement', loan_repayment:'Loan repayment',
}
const title = (s:string) => s.charAt(0).toUpperCase() + s.slice(1)
const currency = new Intl.NumberFormat('en-PH', {style:'currency',currency:'PHP'})

// Only the authenticated API can populate this store. No local demo data.
export const useMemberStore = defineStore('memberApi', () => {
  const profile = ref<Profile>()
  const entries = ref<Entry[]>([])
  const applications = ref<LoanRecord[]>([])
  const requestsData = ref<Request[]>([])
  const error = ref('')
  const busy = ref(false)
  const currentUser = computed(() => {
    const p = profile.value
    if (!p?.account) return null
    return {...p, ...p.account, accountType:p.role === 'organization' ? 'Organization' : 'Member'}
  })
  const transactions = computed(() => entries.value.map(t => ({
    ...t, userId: profile.value?.id, type: types[t.type] || t.type, date:t.createdAt,
    credit:['deposit','transfer_in','loan_disbursement'].includes(t.type),
    description: t.note || t.counterpartyName || types[t.type] || t.type, status:'Completed',
  })))
  const requests = computed(() => requestsData.value.map(r => ({
    ...r, userId:profile.value?.id, type:title(r.kind), date:r.createdAt, status:title(r.status),
  })))
  const loans = computed(() => applications.value.map(l => ({
    ...l, userId:profile.value?.id, status:title(l.status), paid:l.amountPaid,
  })))
  let generation = 0
  function reset() {
    generation++
    profile.value = undefined
    entries.value = []
    applications.value = []
    requestsData.value = []
    error.value = ''
  }
  async function request<T>(path:string, body?:object, method?:'PATCH') {
    const token = sessionStorage.getItem(sessionKey)
    if (!token) throw new Error('Sign in again.')
    const result = await api<T>(path,body,token,method)
    if (token !== sessionStorage.getItem(sessionKey)) throw new Error('Session changed.')
    return result
  }
  async function load(path:string) {
    const version = ++generation
    const user = await request<Profile>('/auth/me')
    if (version !== generation) return false
    if (user.role === 'admin') return 'admin'
    if (!['member','organization'].includes(user.role) || user.status !== 'active' || !user.account)
      throw new Error('An approved account is required.')
    if (user.id !== profile.value?.id) {
      entries.value = []; applications.value = []; requestsData.value = []
    }
    profile.value = user
    error.value = ''
    try {
      const [history, pending, loans] = await Promise.all([
        ['/home','/history','/deposit'].includes(path)
          ? request<Entry[]>('/transactions?limit='+(path === '/home' ? '5' : '500')+(path === '/deposit' ? '&type=deposit' : '')) : null,
        ['/deposit','/withdraw'].includes(path) ? request<Request[]>('/requests') : null,
        path === '/loan' ? request<LoanRecord[]>('/loans') : null,
      ])
      if (version !== generation) return false
      if (history) entries.value = history
      if (pending) requestsData.value = pending
      if (loans) applications.value = loans
    } catch (e) {
      if (version !== generation) return false
      if (!sessionStorage.getItem(sessionKey)) throw e
      entries.value = []; applications.value = []; requestsData.value = []
      error.value = 'Some activity could not load. Refresh to try again.'
    }
    return true
  }
  return { currentUser, transactions, myTransactions: transactions, requests, loans, busy, error,
    reset, request, load, money: (pesos:number) => currency.format(pesos) }
})
