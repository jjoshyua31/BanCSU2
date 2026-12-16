<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { User } from '@/stores/bank'
import { adminApi } from '@/lib/adminSession'
import { money, type ReviewItem } from '@/lib/review'
const { directory, pendingMembers, pendingOrgs } = inject<any>('adminFeatureContext')!
type Entry = { reference:string; date:string; type:string; amount:number; holder:string; note?:string }
const loans = ref<ReviewItem[]>([])
const transactions = ref<Entry[]>([])
const pendingRequests = ref<ReviewItem[]>([])
const error = ref('')
const loaded = ref(false)
const pendingLoans = computed(() => loans.value.filter(l => l.status === 'pending'))
const approvedLoans = computed(() => loans.value.filter(l => l.status === 'approved'))
const outstanding = computed(() => approvedLoans.value.reduce((sum,l) => sum+l.totalDue-l.amountPaid,0))
const attentionCount = computed(() => pendingLoans.value.length + pendingRequests.value.length + pendingMembers.value.length + pendingOrgs.value.length)
const recentTransactions = computed(() => transactions.value.slice(0,5).map(tx => ({
  ...tx,id:tx.reference,description:tx.note || tx.holder,status:'Completed',
})))
const monthlyActivity = computed(() => {
  const now = new Date()
  return Array.from({length:6},(_,i) => {
    const d = new Date(now.getFullYear(),now.getMonth()-5+i,1)
    const end = new Date(d.getFullYear(),d.getMonth()+1,1)
    return { label:d.toLocaleDateString('en',{month:'short'}),
      count:transactions.value.filter(t => new Date(t.date)>=d && new Date(t.date)<end).length }
  })
})
const maxMonthlyActivity = computed(() => Math.max(1,...monthlyActivity.value.map(m=>m.count)))
const loanStatusSummary = computed(() => ['Pending','Approved','Rejected','Paid'].map(label=>({
  label,color:label.toLowerCase(),count:loans.value.filter(l=>l.status===label.toLowerCase()).length,
})))
const maxLoanCount = computed(() => Math.max(1,...loanStatusSummary.value.map(s=>s.count)))
onMounted(async () => {
  try {
    const [l,r,t] = await Promise.all([adminApi<ReviewItem[]>('loans'),adminApi<ReviewItem[]>('requests?status=pending'),adminApi<Entry[]>('reports/transactions')])
    loans.value=l; pendingRequests.value=r; transactions.value=t
    loaded.value=true
  } catch(e) { error.value=e instanceof Error ? e.message : 'Unable to load the overview.' }
})
</script>
<template>
  <p v-if="error" role="alert">{{ error }}</p>
  <p v-else-if="!loaded" role="status">Loading activity…</p>
  <template v-else>
  <p class="admin-notice" v-if="transactions.length >= 5000">Activity covers the latest 5,000 entries.</p>
  <!-- Summary Cards -->
  <div class="admin-metric-grid">
    <article class="admin-metric-card">
      <div class="metric-label">
        <span class="metric-dot green"></span>
        Registered members
      </div>

      <strong>
        {{
          directory.filter(
            (user: User) =>
              user.role === 'member' &&
              user.status === 'active',
          ).length
        }}
      </strong>

      <small>
        {{
          directory.filter(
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

      <strong>{{ money(outstanding) }}</strong>

      <small>Outstanding including interest</small>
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
        <strong>{{ loans.length }}</strong>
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
          <strong>Member and organization applications</strong>
          <small>{{ pendingMembers.length + pendingOrgs.length }} waiting for review</small>
        </span>

        <b>{{ pendingMembers.length + pendingOrgs.length }}</b>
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
            {{ money(tx.amount) }}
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
</template>

