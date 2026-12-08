
<script setup lang="ts">
import { inject } from 'vue'
import { RouterLink } from 'vue-router'

const {
  bank,
  transactionSearch,
  transactionType,
  transactionStatus,
  totalPaid,
  totalDeposits,
  totalWithdrawals,
  totalTransfers,
  totalVolume,
  transactionTypes,
  filteredTransactions,
  loanStatusSummary,
  maxLoanCount,
  completedLoans,
  earlyPayers,
  earlyPayerRate,
  outstanding,
  exportTransactions,
  exportEarlyPayers,
} = inject<any>('adminFeatureContext')!

const completedLoanCount = () =>
  Array.isArray(completedLoans.value ?? completedLoans)
    ? (completedLoans.value ?? completedLoans).length
    : Number(completedLoans.value ?? completedLoans) || 0

const earlyPayerCount = () =>
  Array.isArray(earlyPayers.value ?? earlyPayers)
    ? (earlyPayers.value ?? earlyPayers).length
    : 0

const otherCompletedLoans = () =>
  Math.max(0, completedLoanCount() - earlyPayerCount())

const safeEarlyPayerRate = () => {
  const rate = Number(earlyPayerRate.value ?? earlyPayerRate)
  return Number.isFinite(rate) ? Math.min(100, Math.max(0, rate)) : 0
}
</script>

<template>
  <div class="admin-notice">
    <span aria-hidden="true">ⓘ</span>
    Exported reports contain the records currently stored in the database.
  </div>

  <!-- EARLY PAYER REPORT -->
  <section class="admin-panel early-payer-report-card">
    <div class="early-payer-layout">
      <!-- LEFT: REPORT DETAILS AND METRICS -->
      <div class="early-payer-content">
        <div class="admin-panel-heading">
          <div class="early-payer-heading-text">
            <h2>Early payer report</h2>
            <p>Early repayment share</p>
            <small>
              Track borrowers who fully repaid their loans before the due date.
            </small>
          </div>

          <RouterLink to="/admin/analytics" class="btn ghost">
            View analytics →
          </RouterLink>
        </div>

        <!-- Equal-sized metric cards; summary circle removed -->
        <div class="report-metric-grid early-payer-metrics">
          <article class="admin-metric-card">
            <div class="metric-label">Early payers</div>
            <strong>{{ earlyPayerCount() }}</strong>
            <small>Qualifying early repayments</small>
          </article>

          <article class="admin-metric-card">
            <div class="metric-label">Early-payer rate</div>
            <strong>{{ safeEarlyPayerRate() }}%</strong>
            <small>Of completed loans</small>
          </article>

          <article class="admin-metric-card">
            <div class="metric-label">Completed loans</div>
            <strong>{{ completedLoanCount() }}</strong>
            <small>Fully repaid loan records</small>
          </article>
        </div>

        <div class="section-actions">
          <button
            class="btn primary"
            type="button"
            @click="exportEarlyPayers"
          >
            Export early-payer CSV
          </button>
        </div>
      </div>

      <!-- RIGHT: REPAYMENT PIE CHART -->
      <aside class="early-payer-chart">
        <h3>Repayment breakdown</h3>
        <p class="chart-subtitle">
          Early payers vs. other completed loans
        </p>

        <div
          class="early-payer-pie"
          role="img"
          :aria-label="`${earlyPayerCount()} early payers and ${otherCompletedLoans()} other completed loans`"
          :style="{
            background: completedLoanCount() === 0
              ? 'var(--border, #2d3b32)'
              : `conic-gradient(
                  #22b96f 0%,
                  #22b96f ${safeEarlyPayerRate()}%,
                  var(--border, #2d3b32) ${safeEarlyPayerRate()}%,
                  var(--border, #2d3b32) 100%
                )`
          }"
        >
          <div class="pie-center">
            <strong>{{ safeEarlyPayerRate() }}%</strong>
            <span>Early payers</span>
          </div>
        </div>

        <div class="early-payer-legend">
          <div>
            <span class="legend-dot early"></span>
            <span>Early payers</span>
            <strong>{{ earlyPayerCount() }}</strong>
          </div>

          <div>
            <span class="legend-dot other"></span>
            <span>Other completed loans</span>
            <strong>{{ otherCompletedLoans() }}</strong>
          </div>
        </div>

        <p v-if="completedLoanCount() === 0" class="chart-empty-note">
          No completed loans to display yet.
        </p>
      </aside>
    </div>
  </section>

  <!-- TRANSACTION SUMMARY CARDS -->
  <div class="report-metric-grid transaction-summary-grid">
    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot green"></span>
        Total transactions
      </div>
      <strong>{{ bank.transactions.length }}</strong>
      <small>All recorded transaction entries</small>
    </article>

    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot green"></span>
        Deposits recorded
      </div>
      <strong>
        {{ bank.transactions.filter((tx: any) => tx.type === 'Deposit').length }}
      </strong>
      <small>{{ bank.money(totalDeposits) }} total deposit volume</small>
    </article>

    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot amber"></span>
        Withdrawals
      </div>
      <strong>
        {{ bank.transactions.filter((tx: any) => tx.type === 'Withdrawal').length }}
      </strong>
      <small>{{ bank.money(totalWithdrawals) }} total withdrawal volume</small>
    </article>

    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot blue"></span>
        Transfers
      </div>
      <strong>{{ totalTransfers }}</strong>
      <small>Sent and received entries included</small>
    </article>
  </div>

  <!-- TRANSACTION MIX AND LOAN PORTFOLIO -->
  <div class="report-summary-grid">
    <section class="admin-panel report-volume-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Transaction mix</h2>
          <p>Breakdown by recorded transaction type</p>
        </div>
      </div>

      <div class="report-mix-row">
        <div class="report-mix-label">
          <span>Deposits</span>
          <strong>
            {{ bank.transactions.filter((tx: any) => tx.type === 'Deposit').length }}
          </strong>
        </div>
        <div class="report-mix-track">
          <span
            class="deposit-fill"
            :style="{
              width: `${bank.transactions.length
                ? (bank.transactions.filter((tx: any) => tx.type === 'Deposit').length / bank.transactions.length) * 100
                : 0}%`
            }"
          ></span>
        </div>
      </div>

      <div class="report-mix-row">
        <div class="report-mix-label">
          <span>Withdrawals</span>
          <strong>
            {{ bank.transactions.filter((tx: any) => tx.type === 'Withdrawal').length }}
          </strong>
        </div>
        <div class="report-mix-track">
          <span
            class="withdrawal-fill"
            :style="{
              width: `${bank.transactions.length
                ? (bank.transactions.filter((tx: any) => tx.type === 'Withdrawal').length / bank.transactions.length) * 100
                : 0}%`
            }"
          ></span>
        </div>
      </div>

      <div class="report-mix-row">
        <div class="report-mix-label">
          <span>Transfers</span>
          <strong>{{ totalTransfers }}</strong>
        </div>
        <div class="report-mix-track">
          <span
            class="transfer-fill"
            :style="{
              width: `${bank.transactions.length
                ? (totalTransfers / bank.transactions.length) * 100
                : 0}%`
            }"
          ></span>
        </div>
      </div>

      <div class="report-total-line">
        <span>Total transaction volume</span>
        <strong>{{ bank.money(totalVolume) }}</strong>
      </div>
    </section>

    <section class="admin-panel report-loan-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Loan portfolio</h2>
          <p>Current loan repayment snapshot</p>
        </div>

        <RouterLink to="/admin/loans" class="admin-inline-link">
          Manage →
        </RouterLink>
      </div>

      <div class="loan-portfolio-metrics">
        <div>
          <span>Principal issued</span>
          <strong>
            {{
              bank.money(
                bank.loans.reduce(
                  (sum: number, loan: any) =>
                    sum + (Number(loan.principal) || 0),
                  0,
                ),
              )
            }}
          </strong>
        </div>

        <div>
          <span>Principal repaid</span>
          <strong class="positive-value">{{ bank.money(totalPaid) }}</strong>
        </div>

        <div>
          <span>Outstanding</span>
          <strong>{{ bank.money(outstanding) }}</strong>
        </div>
      </div>

      <div
        v-for="item in loanStatusSummary"
        :key="item.label"
        class="loan-status-row compact"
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
              width: `${maxLoanCount
                ? (item.count / maxLoanCount) * 100
                : 0}%`
            }"
          ></div>
        </div>
      </div>
    </section>
  </div>

  <!-- TRANSACTION REPORT TABLE -->
  <section class="admin-panel report-table-panel">
    <div class="admin-panel-heading report-table-heading">
      <div>
        <h2>Transaction report</h2>
        <p>Search, filter, and export available transaction records.</p>
      </div>

      <button
        class="btn primary"
        type="button"
        @click="exportTransactions"
      >
        Export transaction CSV ↓
      </button>
    </div>

    <div class="report-filters">
      <label class="report-search">
        <span class="sr-only">Search transactions</span>
        <input
          v-model="transactionSearch"
          type="search"
          placeholder="Search description or reference..."
        />
      </label>

      <label>
        <span class="sr-only">Filter transaction type</span>
        <select v-model="transactionType">
          <option value="all">All types</option>
          <option v-for="type in transactionTypes" :key="type" :value="type">
            {{ type }}
          </option>
        </select>
      </label>

      <label>
        <span class="sr-only">Filter transaction status</span>
        <select v-model="transactionStatus">
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>

      <button
        type="button"
        class="btn ghost"
        @click="transactionSearch = ''; transactionType = 'all'; transactionStatus = 'all'"
      >
        Reset filters
      </button>
    </div>

    <div class="report-result-count">
      Showing {{ filteredTransactions.length }} of
      {{ bank.transactions.length }} transactions
    </div>

    <div
      v-if="filteredTransactions.length"
      class="table-wrap report-table-wrap"
    >
      <table>
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Date</th>
            <th>Reference</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="tx in filteredTransactions" :key="tx.id">
            <td>
              <div class="report-transaction-name">
                <span
                  class="report-row-icon"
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

                <span>
                  <strong>{{ tx.description }}</strong>
                  <small>Account ID {{ tx.userId }}</small>
                </span>
              </div>
            </td>

            <td>{{ tx.type }}</td>
            <td class="report-amount">{{ bank.money(tx.amount) }}</td>

            <td>
              <span class="status" :class="tx.status.toLowerCase()">
                {{ tx.status }}
              </span>
            </td>

            <td>{{ new Date(tx.date).toLocaleDateString() }}</td>
            <td class="reference-cell">{{ tx.reference || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state report-empty-state">
      No transactions match these filters.
    </div>
  </section>
</template>

<style scoped>
.admin-notice {
  margin-bottom: 16px;
}

.early-payer-report-card {
  margin: 0;
}

.early-payer-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(260px, 300px);
  align-items: stretch;
  gap: 20px;
  min-width: 0;
}

.early-payer-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  min-width: 0;
}

.early-payer-content .admin-panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin: 0;
}

.early-payer-heading-text {
  min-width: 0;
}

.early-payer-content .admin-panel-heading h2 {
  margin-top: 0;
}

.early-payer-content .admin-panel-heading p {
  margin: 6px 0;
}

.early-payer-content .admin-panel-heading small {
  display: block;
  line-height: 1.5;
}

/* The three metric cards fill the available left-side width evenly. */

.early-payer-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
  gap: 14px;
  width: 100%;
  margin: 0;
}

.early-payer-metrics > * {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 116px;
  height: 100%;
}

.early-payer-metrics .admin-metric-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 18px;
}

.early-payer-metrics .admin-metric-card strong {
  display: block;
  margin: 0;
  font-size: 28px;
  line-height: 1.25;
}

.early-payer-metrics .admin-metric-card small {
  font-size: 11px;
  line-height: 1.5;
}


.section-actions {
  display: flex;
  justify-content: flex-start;
}

/* Pie chart remains on the right, separated by one divider. */
.early-payer-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 12px 0 12px 20px;
  border-left: 1px solid var(--border, #2d3b32);
  box-sizing: border-box;
}

.early-payer-chart h3 {
  margin: 0;
  font-size: 15px;
  text-align: center;
}

.chart-subtitle {
  margin: 7px 0 16px;
  color: var(--text-secondary, #9db0a3);
  font-size: 11px;
  line-height: 1.5;
  text-align: center;
}

.early-payer-pie {
  display: grid;
  place-items: center;
  width: min(100%, 200px);
  aspect-ratio: 1;
  flex-shrink: 0;
  border-radius: 50%;
}

.pie-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 58%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--surface, #18211b);
}

.pie-center strong {
  color: var(--text, #e8efe9);
  font-size: clamp(22px, 2vw, 30px);
  font-weight: 800;
}

.pie-center span {
  margin-top: 4px;
  color: var(--text-secondary, #9db0a3);
  font-size: 10px;
  text-align: center;
}

.early-payer-legend {
  display: grid;
  gap: 11px;
  width: 100%;
  max-width: 240px;
  margin-top: 18px;
}

.early-payer-legend > div {
  display: grid;
  grid-template-columns: 10px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  font-size: 11px;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.legend-dot.early {
  background: #22b96f;
}

.legend-dot.other {
  background: var(--border, #2d3b32);
}

.early-payer-legend strong {
  font-variant-numeric: tabular-nums;
}

.chart-empty-note {
  color: var(--text-secondary, #9db0a3);
  font-size: 11px;
  text-align: center;
}

.transaction-summary-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 16px;
  margin-bottom: 0;
  gap: 12px;
}

.transaction-summary-grid > * {
  min-width: 0;
}

.report-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 16px;
  min-width: 0;
}

.report-summary-grid > .admin-panel {
  min-width: 0;
  margin: 0;
}

.report-table-panel {
  margin-top: 16px;
}

.admin-panel-heading {
  gap: 16px;
  margin-bottom: 16px;
}

.report-metric-grid {
  gap: 12px;
}

.report-mix-row {
  margin-bottom: 16px;
}

.report-mix-label {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.report-mix-track {
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--border, #2d3b32);
}

.report-mix-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.deposit-fill {
  background: #22b96f;
}

.withdrawal-fill {
  background: #f59e0b;
}

.transfer-fill {
  background: #60a5fa;
}

.report-total-line {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--border, #2d3b32);
}

.loan-portfolio-metrics {
  display: grid;
  gap: 16px;
  margin-bottom: 16px;
}

.loan-portfolio-metrics > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.loan-portfolio-metrics span {
  color: var(--text-secondary, #9db0a3);
}

.loan-status-row {
  margin-top: 12px;
}

.loan-status-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.loan-status-label strong {
  margin-left: auto;
}

.loan-status-track {
  height: 7px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--border, #2d3b32);
}

.loan-status-fill {
  height: 100%;
  border-radius: inherit;
}

.report-filters {
  display: grid;
  grid-template-columns:
    minmax(180px, 1fr)
    minmax(120px, 170px)
    minmax(120px, 170px)
    auto;
  gap: 12px;
  margin-bottom: 16px;
}

.report-filters label,
.report-filters input,
.report-filters select {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
}

.report-result-count {
  margin-bottom: 12px;
  color: var(--text-secondary, #9db0a3);
  font-size: 12px;
}

.report-table-wrap {
  margin-top: 12px;
  overflow-x: auto;
}

.report-transaction-name {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 180px;
}

.report-transaction-name > span:last-child {
  display: grid;
  gap: 4px;
}

.report-transaction-name small {
  color: var(--text-secondary, #9db0a3);
}

.report-row-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--surface, #18211b);
}

.report-amount {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.reference-cell {
  overflow-wrap: anywhere;
}

/* Tablet layout */
@media (max-width: 900px) {
  .early-payer-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }

  .early-payer-chart {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(120px, 180px);
    grid-template-rows: auto auto 1fr;
    justify-items: center;
    column-gap: 20px;
    padding: 18px 0 0;
    border-top: 1px solid var(--border, #2d3b32);
    border-left: 0;
  }

  .early-payer-chart h3,
  .chart-subtitle {
    grid-column: 1;
    justify-self: center;
  }

  .chart-subtitle {
    margin-bottom: 12px;
  }

  .early-payer-pie {
    grid-column: 2;
    grid-row: 1 / span 3;
    width: min(100%, 180px);
  }

  .early-payer-legend {
    grid-column: 1;
    grid-row: 3;
    align-self: start;
    margin-top: 0;
  }

  .chart-empty-note {
    grid-column: 1 / -1;
  }

  .transaction-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .report-summary-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .report-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Mobile layout */
@media (max-width: 600px) {
  .early-payer-content .admin-panel-heading {
    flex-direction: column;
  }

  .early-payer-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .early-payer-metrics .admin-metric-card {
    padding: 10px;
  }

  .early-payer-metrics .admin-metric-card strong {
    font-size: 20px;
  }

  .early-payer-metrics .admin-metric-card small {
    font-size: 10px;
  }

  .early-payer-chart {
    display: flex;
    flex-direction: column;
    padding-top: 18px;
  }

  .early-payer-pie {
    width: min(100%, 190px);
  }

  .early-payer-legend {
    margin-top: 16px;
  }

  .transaction-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .report-filters {
    grid-template-columns: minmax(0, 1fr);
  }

  .admin-panel-heading {
    gap: 12px;
    margin-bottom: 12px;
  }
}

@media (max-width: 380px) {
  .early-payer-metrics {
    grid-template-columns: minmax(0, 1fr);
  }

  .early-payer-metrics .admin-metric-card {
    min-height: 88px;
  }
}
</style>
