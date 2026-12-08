
<script setup lang="ts">
import { inject } from 'vue'
import { RouterLink } from 'vue-router'
import type { User } from '@/stores/bank'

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
  saveSettings,
} = inject<any>('adminFeatureContext')!
</script>

<template>
  <div class="admin-notice">
    <span aria-hidden="true">ⓘ</span>
    Simulated data only · No real money moves.
    BanCSU is a fictional student project.
  </div>

  <!-- Summary Cards -->
  <div class="admin-metric-grid">
    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot green"></span>
        Registered members
      </div>

      <strong>
        {{
          bank.users.filter(
            (user: User) =>
              user.role === 'member' &&
              user.status === 'active',
          ).length
        }}
      </strong>

      <small>
        {{
          bank.users.filter(
            (user: User) => user.role === 'member',
          ).length
        }}
        member accounts total
      </small>
    </article>

    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot blue"></span>
        Active loans
      </div>

      <strong>{{ approvedLoans.length }}</strong>

      <small>
        {{ pendingLoans.length }} awaiting review
      </small>
    </article>

    <article class="admin-metric-card featured-metric">
      <div class="metric-label">
        <span class="metric-dot green"></span>
        Outstanding principal
      </div>

      <strong>{{ bank.money(outstanding) }}</strong>

      <small>Remaining loan principal</small>
    </article>

    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot amber"></span>
        Needs attention
      </div>

      <strong :class="{ 'metric-alert': attentionCount > 0 }">
        {{ attentionCount }}
      </strong>

      <small>Items across approval queues</small>
    </article>
  </div>

  <!-- Overview Charts and Panels -->
  <div class="admin-dashboard-grid">
    <!-- Transaction Activity -->
    <section class="admin-panel admin-chart-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Transaction activity</h2>
          <p>Recorded transactions over the last six months</p>
        </div>

        <span class="chart-legend">
          <i></i>
          Transactions
        </span>
      </div>

      <div
        class="activity-chart"
        role="img"
        aria-label="Bar chart showing recorded transactions by month"
      >
        <div class="chart-y-labels">
          <span>{{ maxMonthlyActivity }}</span>
          <span>{{ Math.ceil(maxMonthlyActivity / 2) }}</span>
          <span>0</span>
        </div>

        <div class="activity-chart-body">
          <div class="chart-grid-line line-one"></div>
          <div class="chart-grid-line line-two"></div>
          <div class="chart-grid-line line-three"></div>

          <div
            v-for="month in monthlyActivity"
            :key="month.label"
            class="activity-bar-column"
          >
            <span class="activity-count">
              {{ month.count }}
            </span>

            <div class="activity-bar-track">
              <div
                class="activity-bar"
                :style="{
                  height: `${Math.max(
                    month.count ? 10 : 3,
                    (month.count / Math.max(maxMonthlyActivity, 1)) * 100,
                  )}%`,
                }"
              ></div>
            </div>

            <span class="activity-month">
              {{ month.label }}
            </span>
          </div>
        </div>
      </div>

      <div class="chart-footnote">
        Based on records currently stored in this demo.
      </div>
    </section>

    <!-- Loan Status -->
    <section class="admin-panel loan-status-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Loan status</h2>
          <p>Applications by current status</p>
        </div>
      </div>

      <div class="loan-status-total">
        <strong>{{ bank.loans.length }}</strong>
        <span>Total applications</span>
      </div>

      <div
        v-for="item in loanStatusSummary"
        :key="item.label"
        class="loan-status-row"
      >
        <div class="loan-status-label">
          <span :class="['status-dot', item.color]"></span>
          {{ item.label }}
          <strong>{{ item.count }}</strong>
        </div>

        <div class="loan-status-track">
          <div
            :class="['loan-status-fill', item.color]"
            :style="{
              width: `${(item.count / Math.max(maxLoanCount, 1)) * 100}%`,
            }"
          ></div>
        </div>
      </div>

      <RouterLink to="/admin/loans" class="admin-inline-link">
        View loan applications <span>→</span>
      </RouterLink>
    </section>

    <!-- Needs Attention -->
    <section class="admin-panel attention-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Needs attention</h2>
          <p>Items that may need your review</p>
        </div>

        <span class="admin-count-badge">
          {{ attentionCount }}
        </span>
      </div>

      <RouterLink to="/admin/organizations" class="attention-row">
        <span class="attention-icon org">▦</span>

        <span>
          <strong>Organization applications</strong>
          <small>{{ pendingOrgs.length }} waiting for review</small>
        </span>

        <b>{{ pendingOrgs.length }}</b>
        <span class="attention-arrow">›</span>
      </RouterLink>

      <RouterLink to="/admin/loans" class="attention-row">
        <span class="attention-icon loan">↗</span>

        <span>
          <strong>Loan applications</strong>
          <small>{{ pendingLoans.length }} waiting for review</small>
        </span>

        <b>{{ pendingLoans.length }}</b>
        <span class="attention-arrow">›</span>
      </RouterLink>

      <RouterLink to="/admin/queues" class="attention-row">
        <span class="attention-icon queue">⇄</span>

        <span>
          <strong>Deposit / withdrawal requests</strong>
          <small>{{ pendingRequests.length }} waiting for review</small>
        </span>

        <b>{{ pendingRequests.length }}</b>
        <span class="attention-arrow">›</span>
      </RouterLink>
    </section>

    <!-- Recent Transactions -->
    <section class="admin-panel recent-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Recent transactions</h2>
          <p>Latest recorded account activity</p>
        </div>

        <RouterLink to="/admin/reports" class="admin-inline-link">
          View report <span>→</span>
        </RouterLink>
      </div>

      <div
        v-if="recentTransactions.length"
        class="admin-recent-list"
      >
        <div
          v-for="tx in recentTransactions.slice(0, 5)"
          :key="tx.id"
          class="admin-recent-row"
        >
          <span
            class="recent-tx-icon"
            :class="tx.type.toLowerCase().replaceAll(' ', '-')"
          >
            {{
              tx.type.toLowerCase().includes('deposit')
                ? '↓'
                : tx.type.toLowerCase().includes('withdrawal')
                  ? '↑'
                  : '⇄'
            }}
          </span>

          <span class="recent-tx-copy">
            <strong>{{ tx.description }}</strong>
            <small>
              {{ tx.type }} ·
              {{ new Date(tx.date).toLocaleDateString() }}
            </small>
          </span>

          <strong class="recent-tx-amount">
            {{ bank.money(tx.amount) }}
          </strong>

          <span class="status" :class="tx.status.toLowerCase()">
            {{ tx.status }}
          </span>
        </div>
      </div>

      <div v-else class="empty-state">
        No transactions recorded yet.
      </div>
    </section>
  </div>

  <!-- Admin Quick Actions -->
  <section class="admin-quick-actions">
    <RouterLink to="/admin/queues">
      <span>⇄</span>
      <strong>Review requests</strong>
      <small>Approve deposits and withdrawals</small>
      <b>→</b>
    </RouterLink>

    <RouterLink to="/admin/users">
      <span>♙</span>
      <strong>Manage users</strong>
      <small>Review member accounts</small>
      <b>→</b>
    </RouterLink>

    <RouterLink to="/admin/reports">
      <span>▤</span>
      <strong>Open reports</strong>
      <small>Filter activity and export CSV</small>
      <b>→</b>
    </RouterLink>

    <RouterLink to="/admin/analytics">
      <span>↗</span>
      <strong>Early Payers</strong>
      <small>Review early repayment records</small>
      <b>→</b>
    </RouterLink>
  </section>
</template>
