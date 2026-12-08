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
            <h2>Loan applications</h2>
            <p class="muted">
              Review loan requests and outstanding balances.
            </p>
          </div>

          <button class="btn ghost" @click="exportLoans">
            Export loan CSV ↓
          </button>
        </div>

        <div
          v-for="loan in bank.loans"
          :key="loan.id"
          class="admin-row"
        >
          <div class="row-main">
            <strong>
              {{ loan.applicant }} · {{ bank.money(loan.principal) }}
            </strong>

            <small>
              {{ loan.purpose }} · {{ loan.termMonths }} months ·
              {{ loan.date }}
            </small>

            <small>
              Paid {{ bank.money(loan.paid) }} · Outstanding
              {{ bank.money(Math.max(0, loan.principal - loan.paid)) }}
            </small>
          </div>

          <span
            class="status"
            :class="loan.status.toLowerCase()"
          >
            {{ loan.status }}
          </span>

          <div
            v-if="loan.status === 'Pending'"
            class="row-actions"
          >
            <button
              class="btn small primary"
              @click="decide('loans', loan.id, 'Approved')"
            >
              Approve
            </button>

            <button
              class="btn small danger"
              @click="decide('loans', loan.id, 'Rejected')"
            >
              Reject
            </button>
          </div>
        </div>

        <div v-if="!bank.loans.length" class="empty-state">
          No loan applications yet.
        </div>
      </section>
    
</template>
