
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useBankStore } from '@/stores/bank'

const bank = useBankStore()

function dateOnly(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const normalized = value.slice(0, 10)
  const parsed = new Date(`${normalized}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) {
    return null
  }

  return normalized
}

function recordedPaidDate(loan: unknown): string | null {
  if (!loan || typeof loan !== 'object') {
    return null
  }

  const record = loan as Record<string, unknown>
  const dateFields = [
    'paidDate',
    'paymentDate',
    'repaidAt',
    'completedAt',
    'paidAt',
  ]

  for (const field of dateFields) {
    const value = record[field]

    if (typeof value === 'string' && value.trim()) {
      return dateOnly(value)
    }
  }

  return null
}

function formatDate(value: string | null): string {
  if (!value) return 'Not recorded'

  return new Date(`${value}T00:00:00`).toLocaleDateString(
    'en-PH',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    },
  )
}

function dayDifference(
  dueDate: string | null,
  paidDate: string | null,
): number {
  if (!dueDate || !paidDate) return 0

  const due = new Date(`${dueDate}T00:00:00`).getTime()
  const paid = new Date(`${paidDate}T00:00:00`).getTime()

  return Math.max(0, Math.floor((due - paid) / 86400000))
}

function borrowerName(loan: any): string {
  if (loan.applicant) return loan.applicant

  const user = bank.users.find(
    (item: any) => item.id === loan.userId,
  )

  if (!user) return 'Unknown borrower'

  return user.role === 'organization'
    ? user.organizationName || user.fullName
    : user.fullName
}

const completedLoans = computed(() =>
  bank.loans.filter((loan: any) => {
    const status = String(loan.status || '').toLowerCase()

    return (
      status.includes('paid') ||
      (
        Number(loan.principal) > 0 &&
        Number(loan.paid) >= Number(loan.principal)
      )
    )
  }),
)

const earlyPayers = computed(() =>
  bank.loans
    .map((loan: any) => {
      const dueDate = dateOnly(loan.dueDate)
      const paidDate = recordedPaidDate(loan)

      const status = String(loan.status || '')
        .toLowerCase()
        .replaceAll('_', '-')
        .replaceAll(' ', '-')

      const fullyPaid =
        Number(loan.principal) > 0 &&
        Number(loan.paid) >= Number(loan.principal)

      const hasEarlyStatus =
        status.includes('paid-early') ||
        status.includes('early-paid')

      const paidBeforeDue =
        !!dueDate &&
        !!paidDate &&
        paidDate < dueDate

      return {
        id: loan.id,
        applicant: borrowerName(loan),
        principal: Number(loan.principal) || 0,
        paid: Number(loan.paid) || 0,
        dueDate,
        paidDate,
        daysEarly: dayDifference(dueDate, paidDate),
        status: loan.status,
        qualifies: fullyPaid && (paidBeforeDue || hasEarlyStatus),
      }
    })
    .filter((loan: any) => loan.qualifies)
    .sort(
      (a: any, b: any) =>
        b.daysEarly - a.daysEarly || b.paid - a.paid,
    ),
)

const earlyPayerRate = computed(() =>
  completedLoans.value.length
    ? Math.round(
        (earlyPayers.value.length / completedLoans.value.length) * 100,
      )
    : 0,
)

const otherCompletedLoans = computed(() =>
  Math.max(0, completedLoans.value.length - earlyPayers.value.length),
)

const totalPaid = computed(() =>
  bank.loans.reduce(
    (sum: number, loan: any) =>
      sum + (Number(loan.paid) || 0),
    0,
  ),
)

const monthlyEarlyTrend = computed(() => {
  const now = new Date()

  return Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(
      now.getFullYear(),
      now.getMonth() - (5 - index),
      1,
    )

    const key =
      `${monthDate.getFullYear()}-${String(
        monthDate.getMonth() + 1,
      ).padStart(2, '0')}`

    const count = earlyPayers.value.filter((payer: any) => {
      return payer.paidDate?.slice(0, 7) === key
    }).length

    return {
      label: monthDate.toLocaleDateString('en-PH', {
        month: 'short',
      }),
      count,
    }
  })
})

const maxEarlyTrend = computed(() =>
  Math.max(
    1,
    ...monthlyEarlyTrend.value.map((month) => month.count),
  ),
)

function exportEarlyPayers() {
  const rows = [
    [
      'Borrower',
      'Loan amount PHP',
      'Principal paid PHP',
      'Due date',
      'Paid date',
      'Days early',
      'Status',
    ],
    ...earlyPayers.value.map((payer: any) => [
      payer.applicant,
      (payer.principal / 100).toFixed(2),
      (payer.paid / 100).toFixed(2),
      payer.dueDate || '',
      payer.paidDate || '',
      payer.daysEarly,
      payer.status,
    ]),
  ]

  const csv = rows
    .map((row) =>
      row
        .map(
          (value) =>
            `"${String(value).replaceAll('"', '""')}"`,
        )
        .join(','),
    )
    .join('\n')

  const blob = new Blob([csv], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = 'bancsu-early-payers.csv'
  anchor.click()

  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="admin-notice">
    <span aria-hidden="true">ⓘ</span>
    Early-payer status is calculated from available loan records.
    Missing repayment dates are not estimated.
  </div>

  <!-- SUMMARY AND PIE GRAPH -->
  <div class="analytics-overview">
    <div class="report-metric-grid analytics-metrics">
      <article class="admin-metric-card">
        <div class="metric-label">
          <span class="metric-dot blue"></span>
          Completed loans
        </div>
        <strong>{{ completedLoans.length }}</strong>
        <small>Fully repaid loan records</small>
      </article>

      <article class="admin-metric-card featured-metric">
        <div class="metric-label">
          <span class="metric-dot green"></span>
          Early payers
        </div>
        <strong>{{ earlyPayers.length }}</strong>
        <small>Fully repaid before the due date</small>
      </article>

      <article class="admin-metric-card">
        <div class="metric-label">
          <span class="metric-dot amber"></span>
          Early-payer rate
        </div>
        <strong>{{ earlyPayerRate }}%</strong>
        <small>Of completed loans</small>
      </article>

      <article class="admin-metric-card">
        <div class="metric-label">
          <span class="metric-dot green"></span>
          Principal repaid
        </div>
        <strong>{{ bank.money(totalPaid) }}</strong>
        <small>Across all loan records</small>
      </article>
    </div>

    <section class="admin-panel analytics-pie-panel">
      <div class="admin-panel-heading">
        <div>
          <h2>Early-payer breakdown</h2>
          <p>Early payers compared with other completed loans</p>
        </div>
      </div>

      <div
        class="analytics-pie"
        role="img"
        :aria-label="`${earlyPayers.length} early payers and ${otherCompletedLoans} other completed loans`"
        :style="{
          background: `conic-gradient(
            #22b96f 0%,
            #22b96f ${earlyPayerRate}%,
            var(--border, #2d3b32) ${earlyPayerRate}%,
            var(--border, #2d3b32) 100%
          )`,
        }"
      >
        <div class="analytics-pie-center">
          <strong>{{ earlyPayerRate }}%</strong>
          <span>Early payers</span>
        </div>
      </div>

      <div class="analytics-pie-legend">
        <div>
          <span class="legend-dot early"></span>
          <span>Early payers</span>
          <strong>{{ earlyPayers.length }}</strong>
        </div>

        <div>
          <span class="legend-dot other"></span>
          <span>Other completed loans</span>
          <strong>{{ otherCompletedLoans }}</strong>
        </div>
      </div>

      <p
        v-if="completedLoans.length === 0"
        class="chart-empty-note"
      >
        No completed loans to display yet.
      </p>
    </section>
  </div>

  <!-- EARLY PAYER RECORDS -->
  <section class="admin-panel">
    <div class="admin-panel-heading">
      <div>
        <h2>Early payer records</h2>
        <p>Members and organizations with confirmed early repayments</p>
      </div>

      <button
        class="btn primary"
        type="button"
        @click="exportEarlyPayers"
      >
        Export CSV ↓
      </button>
    </div>

    <div v-if="earlyPayers.length" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Borrower</th>
            <th>Loan amount</th>
            <th>Due date</th>
            <th>Paid date</th>
            <th>Days early</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(payer, index) in earlyPayers"
            :key="payer.id"
          >
            <td>{{ index + 1 }}</td>
            <td><strong>{{ payer.applicant }}</strong></td>
            <td>{{ bank.money(payer.principal) }}</td>
            <td>{{ formatDate(payer.dueDate) }}</td>
            <td>{{ formatDate(payer.paidDate) }}</td>
            <td>
              <span class="early-days">
                {{
                  payer.daysEarly > 0
                    ? `${payer.daysEarly} days`
                    : 'Early status recorded'
                }}
              </span>
            </td>
            <td>
              <span class="status completed">
                {{ payer.status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">
      No confirmed early payers yet. A loan must be fully repaid before
      its due date, with a due date and repayment date recorded, to
      calculate days early.
    </div>
  </section>

  <!-- MONTHLY EARLY-PAYMENT TREND -->
  <section class="admin-panel">
    <div class="admin-panel-heading">
      <div>
        <h2>Monthly early-payment trend</h2>
        <p>Recorded early repayments over the last six months</p>
      </div>
    </div>

    <div
      class="early-trend-chart"
      role="img"
      aria-label="Bar chart showing early repayments over the last six months"
    >
      <div
        v-for="month in monthlyEarlyTrend"
        :key="month.label"
        class="early-trend-column"
      >
        <strong>{{ month.count }}</strong>

        <div class="early-trend-track">
          <span
            :style="{
              height: `${month.count
                ? Math.max(12, (month.count / maxEarlyTrend) * 100)
                : 3}%`,
            }"
          ></span>
        </div>

        <small>{{ month.label }}</small>
      </div>
    </div>
  </section>

  <!-- ALL LOAN REPAYMENTS -->
  <section class="admin-panel">
    <div class="admin-panel-heading">
      <div>
        <h2>All loan repayments</h2>
        <p>Review borrower, repayment amount, dates, and status</p>
      </div>

      <RouterLink
        to="/admin/loans"
        class="admin-inline-link"
      >
        Manage loans →
      </RouterLink>
    </div>

    <div v-if="bank.loans.length" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Borrower</th>
            <th>Principal</th>
            <th>Paid</th>
            <th>Outstanding</th>
            <th>Due date</th>
            <th>Paid date</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="loan in bank.loans"
            :key="loan.id"
          >
            <td><strong>{{ borrowerName(loan) }}</strong></td>
            <td>{{ bank.money(loan.principal) }}</td>
            <td>{{ bank.money(loan.paid) }}</td>
            <td>
              {{
                bank.money(
                  Math.max(
                    0,
                    loan.principal - loan.paid,
                  ),
                )
              }}
            </td>
            <td>{{ formatDate(dateOnly(loan.dueDate)) }}</td>
            <td>{{ formatDate(recordedPaidDate(loan)) }}</td>
            <td>
              <span
                class="status"
                :class="String(loan.status).toLowerCase().replaceAll(' ', '-')"
              >
                {{ loan.status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">
      No loan records available.
    </div>
  </section>
</template>

<style scoped>
.admin-notice {
  margin-bottom: 16px;
}

.analytics-overview {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(250px, 0.8fr);
  gap: 16px;
  align-items: stretch;
}

.analytics-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-content: start;
  min-width: 0;
}

.analytics-metrics > * {
  min-width: 0;
}

.analytics-pie-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  margin: 0;
  padding: 20px;
}

.analytics-pie-panel .admin-panel-heading {
  width: 100%;
  margin-bottom: 18px;
}

.analytics-pie {
  display: grid;
  place-items: center;
  width: min(100%, 230px);
  aspect-ratio: 1;
  border-radius: 50%;
}

.analytics-pie-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 58%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--surface, #18211b);
}

.analytics-pie-center strong {
  color: var(--text, #e8efe9);
  font-size: 28px;
  font-weight: 800;
}

.analytics-pie-center span {
  margin-top: 4px;
  color: var(--text-secondary, #9db0a3);
  font-size: 10px;
  text-align: center;
}

.analytics-pie-legend {
  display: grid;
  gap: 11px;
  width: 100%;
  max-width: 250px;
  margin-top: 18px;
}

.analytics-pie-legend > div {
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

.analytics-pie-legend strong {
  font-variant-numeric: tabular-nums;
}

.chart-empty-note {
  color: var(--text-secondary, #9db0a3);
  font-size: 11px;
  text-align: center;
}

.admin-panel {
  margin-top: 16px;
}

.admin-panel + .admin-panel {
  margin-top: 18px;
}

.admin-panel-heading {
  gap: 16px;
  margin-bottom: 16px;
}

.table-wrap {
  margin-top: 12px;
  overflow-x: auto;
}

.early-days {
  color: #22b96f;
  font-weight: 700;
}

.early-trend-chart {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  align-items: end;
  min-height: 190px;
  padding-top: 16px;
}

.early-trend-column {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
  height: 180px;
}

.early-trend-column strong,
.early-trend-column small {
  color: var(--text-secondary, #9db0a3);
  font-size: 12px;
}

.early-trend-track {
  display: flex;
  align-items: flex-end;
  width: 100%;
  max-width: 48px;
  height: 125px;
  overflow: hidden;
  border-radius: 7px 7px 0 0;
  border-bottom: 1px solid var(--border, #2d3b32);
  background: repeating-linear-gradient(
    to top,
    transparent 0,
    transparent 30px,
    var(--border, #2d3b32) 31px
  );
}

.early-trend-track span {
  display: block;
  width: 100%;
  min-height: 3px;
  border-radius: 6px 6px 0 0;
  background: #22b96f;
}

@media (max-width: 850px) {
  .analytics-overview {
    grid-template-columns: minmax(0, 1fr);
  }

  .analytics-pie-panel {
    padding: 20px 16px;
  }

  .analytics-pie {
    width: min(100%, 200px);
  }
}

@media (max-width: 600px) {
  .analytics-metrics {
    gap: 10px;
  }

  .admin-panel,
  .admin-panel + .admin-panel {
    margin-top: 14px;
  }

  .admin-panel-heading {
    gap: 12px;
    margin-bottom: 12px;
  }

  .early-trend-chart {
    gap: 7px;
  }

  .early-trend-column {
    height: 160px;
  }

  .early-trend-track {
    height: 105px;
  }
}
</style>
