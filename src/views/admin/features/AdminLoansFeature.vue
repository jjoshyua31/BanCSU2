<script setup lang="ts">
import { inject } from 'vue'
import { useReview, money } from '@/lib/review'
const {items,busy,error,refresh} = useReview('loans')
const {downloadCsv} = inject<any>('adminFeatureContext')!
function exportLoans() {
  const safe = (value:string) => /^\s*[=+@-]/.test(value) ? "'"+value : value
  downloadCsv('loans.csv', [['ID','Borrower','Principal','Term','Total due','Paid','Status'],
    ...items.value.map(l => [l.id,safe(l.borrower),l.principal,l.termMonths,l.totalDue,l.amountPaid,l.status])])
}
</script>
<template>
      <p v-if="error" role="alert">{{ error }}</p>
      <button class="btn small" :disabled="busy" @click="refresh()">{{ busy ? 'Loading…' : 'Refresh' }}</button>


      <section class="card">
        <div class="section-heading">
          <div>
            <h2>Loan applications</h2>
            <p class="muted">
              Review loan requests and outstanding balances.
            </p>
          </div>

          <button class="btn ghost" @click="exportLoans" :disabled="busy">Export loan CSV ↓</button>
        </div>

        <div
          v-for="loan in items"
          :key="loan.id"
          class="admin-row"
        >
          <div class="row-main">
            <strong>
              {{ loan.borrower }} · {{ money(loan.principal) }}
            </strong>

            <small>
              {{ loan.purpose }} · {{ loan.termMonths }} months ·
              {{ new Date(loan.createdAt).toLocaleString() }}
            </small>

            <small>
              Paid {{ money(loan.amountPaid) }} · Outstanding
              {{ money(Math.max(0, loan.totalDue - loan.amountPaid)) }}
            </small>
          </div>

          <span
            class="status"
            :class="loan.status.toLowerCase()"
          >
            {{ loan.status }}
          </span>

          <div
            v-if="loan.status === 'pending'"
            class="row-actions"
          >
            <button
              class="btn small primary"
              :disabled="busy || !!error" @click="refresh(loan, 'approve')"
            >
              Approve
            </button>

            <button
              class="btn small danger"
              :disabled="busy || !!error" @click="refresh(loan, 'reject')"
            >
              Reject
            </button>
          </div>
        </div>

        <div v-if="!items.length" class="empty-state">
          No loan applications yet.
        </div>
      </section>
    
</template>
