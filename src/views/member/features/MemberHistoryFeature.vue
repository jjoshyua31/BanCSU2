<script setup lang="ts">
import { inject } from 'vue'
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
</script>

<template>

      <div class="section-heading">
        <h2>All transactions</h2>
        <span class="pill">
          {{ bank.myTransactions.length }} records
        </span>
      </div>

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
              tx.type === 'Deposit'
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
            :class="tx.type === 'Deposit' ? 'positive' : 'negative'"
          >
            {{ tx.type === 'Deposit' ? '+' : '−' }}{{ bank.money(tx.amount) }}
          </strong>

          <span class="status completed">{{ tx.status }}</span>
        </div>
      </div>

      <div v-else class="empty-state">
        Your transactions will appear here.
      </div>

</template>
