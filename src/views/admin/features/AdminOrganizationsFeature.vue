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
          <h2>Organization registrations</h2>
          <span class="pill">
            {{ bank.organizations.length }} total
          </span>
        </div>

        <div
          v-for="org in bank.organizations"
          :key="org.id"
          class="admin-row"
        >
          <div class="row-main">
            <strong>{{ org.name }}</strong>
            <small>{{ org.representative }} · {{ org.email }}</small>
          </div>

          <span
            class="status"
            :class="org.status.toLowerCase()"
          >
            {{ org.status }}
          </span>

          <div
            v-if="org.status === 'Pending'"
            class="row-actions"
          >
            <button
              class="btn small primary"
              @click="decide('organizations', org.id, 'Approved')"
            >
              Approve
            </button>

            <button
              class="btn small danger"
              @click="decide('organizations', org.id, 'Rejected')"
            >
              Reject
            </button>
          </div>
        </div>

        <div
          v-if="!bank.organizations.length"
          class="empty-state"
        >
          No organization registrations.
        </div>
      </section>

</template>
