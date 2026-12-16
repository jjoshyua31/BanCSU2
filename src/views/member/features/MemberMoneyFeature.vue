<script setup lang="ts">
import { computed, inject } from 'vue'
import { RouterLink } from 'vue-router'
import QRCode from 'qrcode.vue'

const {
  bank,
  page,
  amount,
  recipient,
  note,
  pin,
  purpose,
  term,
  fullName,
  email,
  message,
  error,
  scanMessage,
  scannerActive,
  isStartingScanner,
  submitMoney,
  applyLoan,
  saveProfile,
  copyAccount,
  qrPayload,
  saveQr,
  startScanner,
  stopScanner,
  handleScannedCode
} = inject<any>('bankingFeatureContext')!

const myDeposits = computed(() => bank.transactions.filter((tx: any) => tx.userId === bank.currentUser?.id && tx.type === 'Deposit').sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()))
const depositTotal = (start: Date) => myDeposits.value.filter((tx: any) => new Date(tx.date) >= start).reduce((sum: number, tx: any) => sum + tx.amount, 0)
const weekTotal = computed(() => { const d = new Date(); d.setDate(d.getDate() - 7); return depositTotal(d) })
const monthTotal = computed(() => { const d = new Date(); d.setDate(d.getDate() - 30); return depositTotal(d) })
const yearTotal = computed(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return depositTotal(d) })
const myDepositRequests = computed(() => bank.requests.filter((r: any) => r.userId === bank.currentUser?.id && r.type === 'Deposit').sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()))
function displayDate(value: string) { return new Date(value).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) }
</script>

<template>

      <span class="pill">
        {{
          page === 'transfer'
            ? 'SEND MONEY'
            : page === 'deposit'
              ? 'ADD MONEY'
              : 'CASH OUT'
        }}
      </span>

      <h2>
        {{
          page === 'transfer'
            ? 'Where would you like to send money?'
            : page === 'deposit'
              ? 'Add money to your account'
              : 'Withdraw from your account'
        }}
      </h2>

      <p class="muted">
        Available balance:
        <strong>
          {{ bank.money(bank.currentUser?.balance || 0) }}
        </strong>
      </p>

      <form @submit.prevent="submitMoney">
        <label v-if="page === 'transfer'">
          Recipient account number
          <input
            v-model="recipient"
            required
            placeholder="Enter recipient"
          />
        </label>

        <label>
          Amount (PHP)
          <div class="amount-input">
            <span>₱</span>
            <input
              v-model="amount"
              type="number"
              min="1"
              step="0.01"
              required
              placeholder="0.00"
            />
          </div>
        </label>

        <label>
          Note (optional)
          <input v-model="note" placeholder="What's this for?" />
        </label>

        <label v-if="page === 'transfer' || page === 'withdraw'">
          Six-digit transaction PIN
          <input
            v-model="pin"
            type="password"
            inputmode="numeric"
            pattern="[0-9]{6}"
            maxlength="6"
            autocomplete="off"
            required
            placeholder="Enter transaction PIN"
          />
        </label>

        <div class="info-strip">
          <template v-if="page === 'deposit'">
            ⓘ Cash deposits are not added immediately. Submit your request, then visit the cashier/admin to verify and post the deposit.
          </template>
          <template v-else>
            Set your PIN in <RouterLink to="/profile">Profile</RouterLink> before your first transfer or withdrawal.
          </template>
        </div>

        <button class="btn primary full" :disabled="bank.busy" type="submit">
          {{
            page === 'transfer'
              ? 'Confirm transfer'
              : page === 'deposit'
                ? 'Send deposit request'
                : 'Confirm withdrawal'
          }}
          →
        </button>
      </form>

      <section v-if="page === 'withdraw'" class="deposit-analytics">
        <h3>Withdrawal requests</h3>
        <div class="list-row" v-for="item in bank.requests.filter((r:any) => r.type === 'Withdrawal')" :key="item.id">
          <span>{{ displayDate(item.date) }} · {{ item.status }}</span><strong>{{ bank.money(item.amount) }}</strong>
        </div>
      </section>
      <section v-if="page === 'deposit'" class="deposit-analytics">
        <div class="admin-panel-heading">
          <div>
            <h3>My deposit analytics</h3>
            <p>Based on the latest 500 approved deposits.</p>
          </div>
        </div>
        <div class="deposit-stats">
          <article><span>Last 7 days</span><strong>{{ bank.money(weekTotal) }}</strong></article>
          <article><span>Last 30 days</span><strong>{{ bank.money(monthTotal) }}</strong></article>
          <article><span>Last 12 months</span><strong>{{ bank.money(yearTotal) }}</strong></article>
        </div>
        <h4>Deposit history</h4>
        <div v-if="myDeposits.length" class="deposit-history-list">
          <div v-for="tx in myDeposits" :key="tx.id" class="deposit-history-row">
            <div><strong>{{ tx.description }}</strong><small>{{ displayDate(tx.date) }} · {{ tx.reference || 'No reference' }}</small></div>
            <strong>{{ bank.money(tx.amount) }}</strong>
          </div>
        </div>
        <p v-else class="muted">No approved deposits have been recorded yet.</p>
        <h4>Deposit requests</h4>
        <div v-if="myDepositRequests.length" class="deposit-history-list">
          <div v-for="request in myDepositRequests" :key="request.id" class="deposit-history-row">
            <div><strong>{{ displayDate(request.date) }}</strong><small>Request #{{ request.id }}</small></div>
            <div class="deposit-request-status"><strong>{{ bank.money(request.amount) }}</strong><small>{{ request.status }}</small></div>
          </div>
        </div>
        <p v-else class="muted">You have no deposit requests.</p>
      </section>
</template>

<style scoped>
.deposit-analytics { margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--border, #cfD6d2); }
.deposit-analytics h3 { margin: 0 0 6px; font-size: 19px; }
.deposit-analytics h4 { margin: 24px 0 12px; font-size: 15px; }
.deposit-analytics .admin-panel-heading p { margin: 0; color: var(--text-secondary, #9db0a3); font-size: 13px; }
.deposit-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
.deposit-stats article { display: grid; gap: 8px; padding: 14px; border: 1px solid var(--border, #cfD6d2); border-radius: 12px; min-width: 0; }
.deposit-stats span, .deposit-history-row small { color: var(--text-secondary, #9db0a3); font-size: 12px; }
.deposit-stats strong { font-size: 16px; overflow-wrap: anywhere; }
.deposit-history-list { display: grid; gap: 8px; }
.deposit-history-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px; border: 1px solid var(--border, #cfD6d2); border-radius: 10px; }
.deposit-history-row > div { display: grid; gap: 5px; min-width: 0; }
.deposit-history-row small { overflow-wrap: anywhere; }
.deposit-request-status { text-align: right; }
@media (max-width: 560px) { .deposit-stats { grid-template-columns: 1fr; } .deposit-history-row { align-items: flex-start; } }
</style>
