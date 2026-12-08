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

      <section class="card form-card wide-form">
        <h2>Banking settings</h2>

        <p class="muted">

        </p>

        <form @submit.prevent="saveSettings">
          <label>
            Annual interest rate (%)

            <input
              v-model.number="interestRate"
              type="number"
              min="0"
              step="0.1"
            />
          </label>

          <label>
            Daily transfer limit (PHP)

            <input
              v-model.number="dailyLimit"
              type="number"
              min="1"
              step="100"
            />
          </label>

          <button class="btn primary full" type="submit">
            Save settings
          </button>
        </form>

        <p v-if="saved" class="notice success">
          Settings saved for this page session.
        </p>
      </section>

</template>
