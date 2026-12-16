<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { Download } from 'lucide-vue-next'
import { useMemberStore } from '@/stores/member'
import { sessionKey } from '@/lib/memberApi'

const bank = useMemberStore()
const exporting = ref(false)
const feedback = ref('')
const failure = ref('')
let closed = false
onBeforeUnmount(() => { closed = true })
type Row = {
  id: number; reference: string; createdAt: string; type: string; amount: number
  balanceAfter: number; note: string | null; counterpartyName: string | null
}
type Page = { entries: Row[]; next: number | null }
const labels: Record<string,string> = {
  deposit: 'Deposit', withdrawal: 'Withdrawal', transfer_in: 'Transfer received',
  transfer_out: 'Transfer sent', loan_disbursement: 'Loan disbursement', loan_repayment: 'Loan repayment',
}
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Asia/Manila', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23',
})
function field(value: string | null) {
  const text = (value ?? '').replace(/[\u0000-\u001f\u007f]+/g,' ')
  // Neutralize user-supplied spreadsheet formulas, including leading whitespace.
  const prefix = /^[\s\uFEFF]*[=+@\-＝＋＠－]/u.test(text) ? "'" : ''
  return '"' + prefix + text.replaceAll('"','""') + '"'
}
function csvRow(row: Row) {
  const incoming = ['deposit','transfer_in','loan_disbursement'].includes(row.type)
  const amount = Number(row.amount).toFixed(2)
  return [field(clock.format(new Date(row.createdAt))),field(row.reference),
    field(labels[row.type] || row.type),field(row.counterpartyName),field(row.note),
    incoming ? '' : amount, incoming ? amount : '', Number(row.balanceAfter).toFixed(2)].join(',') + '\r\n'
}
async function downloadHistory() {
  if (exporting.value || !bank.currentUser) return
  const token = sessionStorage.getItem(sessionKey)
  const user = bank.currentUser
  exporting.value = true
  failure.value = ''
  feedback.value = 'Preparing your transaction history…'
  try {
    const parts = ['\uFEFFDate and time (PHT),Reference,Type,Counterparty,Note,Debit (PHP),Credit (PHP),Balance after (PHP)\r\n']
    let count = 0
    let cursor: number | null = null
    do {
      const page: Page = await bank.request<Page>('/transactions/export' + (cursor ? '?before='+cursor : ''))
      if (closed || !token || sessionStorage.getItem(sessionKey) !== token || bank.currentUser?.id !== user.id) return
      if (!Array.isArray(page.entries) || (page.next !== null && (!Number.isInteger(page.next) || page.next <= 0 || (cursor && page.next >= cursor))))
        throw new Error('Unexpected response. Restart the updated backend and try again.')
      parts.push(page.entries.map(csvRow).join(''))
      count += page.entries.length
      cursor = page.next
      feedback.value = 'Preparing '+count+' transactions…'
    } while (cursor !== null)
    if (!count) { feedback.value = 'No completed transactions to download.'; return }
    const url = URL.createObjectURL(new Blob(parts,{type:'text/csv;charset=utf-8'}))
    const link = document.createElement('a')
    link.href = url
    link.download = ['BanCSU',user.role,'history',user.accountNumber.slice(-4),clock.format(new Date()).slice(0,10)].join('-')+'.csv'
    document.body.appendChild(link)
    try { link.click() }
    finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url),60000) }
    feedback.value = 'CSV prepared with '+count+(count === 1 ? ' transaction.' : ' transactions.')
  } catch(e) {
    feedback.value = ''
    failure.value = !sessionStorage.getItem(sessionKey) ? 'Please sign in again to download your history.'
      : e instanceof Error ? e.message : 'Could not prepare your download. Try again.'
  } finally { exporting.value = false }
}
</script>

<template>
  <div class="section-heading history-heading">
    <div>
      <h2>Transaction history</h2>
      <small class="muted" v-if="bank.myTransactions.length">
        {{ bank.myTransactions.length === 500 ? 'Showing the latest 500. CSV includes all completed transactions.' :
          bank.myTransactions.length + (bank.myTransactions.length === 1 ? ' transaction' : ' transactions') }}
      </small>
    </div>
    <button class="btn primary history-download" type="button" @click="downloadHistory"
      :disabled="exporting || (!bank.myTransactions.length && !bank.error)" :aria-busy="exporting">
      <Download :size="17" aria-hidden="true" /> {{ exporting ? 'Preparing…' : 'Download CSV' }}
    </button>
  </div>
  <p v-if="feedback" class="muted" role="status">{{ feedback }}</p>
  <p v-if="failure" class="notice error" role="alert">{{ failure }}</p>
      <div
        v-if="bank.myTransactions.length"
        class="transaction-list"
      >
        <div
          v-for="tx in bank.myTransactions"
          :key="tx.id"
          class="transaction-row"
        >
          <span class="tx-icon">
            {{
              tx.credit
                ? '↓'
                : tx.type === 'Withdrawal'
                  ? '↑'
                  : '⇄'
            }}
          </span>

          <div class="tx-info">
            <strong>{{ tx.description }}</strong>
            <small>
              {{ tx.type }} ·
              {{ new Date(tx.date).toLocaleString() }}
            </small>
          </div>

          <strong
            :class="tx.credit ? 'positive' : 'negative'"
          >
            {{ tx.credit ? '+' : '−' }}{{ bank.money(tx.amount) }}
          </strong>

          <span class="status completed">{{ tx.status }}</span>
        </div>
      </div>

      <div v-else-if="!bank.error" class="empty-state">
        Your transactions will appear here.
      </div>

</template>

<style scoped>
.history-heading { display:flex; flex-wrap:wrap; gap:14px; align-items:center; justify-content:space-between }
.history-download { display:inline-flex; align-items:center; justify-content:center; gap:8px }
.history-download:disabled { opacity:.6; cursor:default }
@media(max-width:520px) { .history-download { width:100% } }
</style>
