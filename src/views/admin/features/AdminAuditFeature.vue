<script setup lang="ts">
import { inject } from 'vue'
import { RouterLink } from 'vue-router'

const {
  bank,
  section,
  interestRate,
  dailyLimit,
  saved,
  transactionSearch,
  transactionType,
  transactionStatus,
  sectionTitles,
  title,
  pendingLoans,
  pendingOrgs,
  pendingRequests,
  approvedLoans,
  outstanding,
  totalPaid,
  totalDeposits,
  totalWithdrawals,
  totalTransfers,
  totalVolume,
  attentionCount,
  recentTransactions,
  transactionTypes,
  filteredTransactions,
  monthlyActivity,
  maxMonthlyActivity,
  loanStatusSummary,
  maxLoanCount,
  completedLoans,
  earlyPayers,
  earlyPayerRate,
  monthlyEarlyTrend,
  maxEarlyTrend,
  decide,
  downloadCsv,
  exportTransactions,
  exportLoans,
  exportEarlyPayers,
  saveSettings
} = inject<any>('adminFeatureContext')!
</script>

<template>

      <section class="card">
        <div class="section-heading">
          <div>
            <h2>Audit log</h2>
            <p class="muted">
              Recent demo activity from available records.
            </p>
          </div>
        </div>

        <div
          v-for="tx in recentTransactions"
          :key="tx.id"
          class="list-row"
        >
          <div>
            <strong>{{ tx.type }} recorded</strong>
            <small>
              {{ tx.description }} ·
              {{ new Date(tx.date).toLocaleString() }}
            </small>
          </div>

          <span class="status completed">Recorded</span>
        </div>

        <div
          v-if="!bank.transactions.length"
          class="empty-state"
        >
          No activity recorded yet.
        </div>
      </section>

</template>
