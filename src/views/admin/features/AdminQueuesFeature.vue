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
            <h2>Pending financial requests</h2>
            <p class="muted">
              Approve or reject deposit and withdrawal requests.
            </p>
          </div>

          <span class="pill">
            {{ pendingRequests.length }} pending
          </span>
        </div>

        <div
          v-for="request in bank.requests"
          :key="request.id"
          class="admin-row"
        >
          <div class="row-main">
            <strong>
              {{ request.type }} · {{ bank.money(request.amount) }}
            </strong>

            <small>
              {{ request.user }} · {{ request.date }}
            </small>
          </div>

          <span
            class="status"
            :class="request.status.toLowerCase()"
          >
            {{ request.status }}
          </span>

          <div
            v-if="request.status === 'Pending'"
            class="row-actions"
          >
            <button
              class="btn small primary"
              @click="decide('requests', request.id, 'Approved')"
            >
              Approve
            </button>

            <button
              class="btn small danger"
              @click="decide('requests', request.id, 'Rejected')"
            >
              Reject
            </button>
          </div>
        </div>

        <div v-if="!bank.requests.length" class="empty-state">
          No requests waiting for review.
        </div>
      </section>

</template>
