
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBankStore } from '@/stores/bank'

const bank = useBankStore()

const selectedUserId = ref('')
const accountSearch = ref('')
const showAccountResults = ref(false)
const amount = ref('')
const note = ref('')
const message = ref('')
const error = ref('')

// Return a readable name for member and organization accounts.
function accountName(user: any): string {
  return user.role === 'organization'
    ? user.organizationName || user.fullName
    : user.fullName
}

// Active member and organization accounts, sorted alphabetically.
const eligibleAccounts = computed(() =>
  bank.users
    .filter(
      (user: any) =>
        ['member', 'organization'].includes(user.role) &&
        user.status === 'active',
    )
    .sort((a: any, b: any) =>
      accountName(a).localeCompare(accountName(b), 'en', {
        sensitivity: 'base',
      }),
    ),
)

// Search by name, username, email, account number, or role.
const filteredAccounts = computed(() => {
  const query = accountSearch.value.trim().toLocaleLowerCase()

  if (!query) return eligibleAccounts.value

  return eligibleAccounts.value.filter((user: any) => {
    const searchable = [
      accountName(user),
      user.fullName,
      user.organizationName,
      user.username,
      user.email,
      user.accountNumber,
      user.role,
    ]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase()

    return searchable.includes(query)
  })
})

const selectedAccount = computed(() =>
  eligibleAccounts.value.find(
    (user: any) => String(user.id) === selectedUserId.value,
  ),
)

function chooseAccount(user: any) {
  selectedUserId.value = String(user.id)
  accountSearch.value = accountName(user)
  showAccountResults.value = false
}

// Completed deposit transactions.
const deposits = computed(() =>
  bank.transactions.filter(
    (tx: any) => tx.type === 'Deposit' && tx.status === 'Completed',
  ),
)

const totalDepositValue = computed(() =>
  deposits.value.reduce(
    (sum: number, tx: any) => sum + tx.amount,
    0,
  ),
)

// Organization deposit totals.
const organizationDeposits = computed(() => {
  const totals = new Map<
    number,
    { id: number; name: string; amount: number; count: number }
  >()

  for (const tx of deposits.value) {
    const user: any = bank.users.find(
      (entry: any) => entry.id === tx.userId,
    )

    if (user?.role !== 'organization') continue

    const current = totals.get(user.id) || {
      id: user.id,
      name: user.organizationName || user.fullName,
      amount: 0,
      count: 0,
    }

    current.amount += tx.amount
    current.count += 1
    totals.set(user.id, current)
  }

  return [...totals.values()].sort((a, b) => b.amount - a.amount)
})

const maxOrganizationDeposit = computed(() =>
  Math.max(1, ...organizationDeposits.value.map((item) => item.amount)),
)

const recentDeposits = computed(() =>
  [...deposits.value]
    .sort(
      (a: any, b: any) =>
        new Date(b.date).getTime() - new Date(a.date).getTime(),
    )
    .slice(0, 12),
)

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

// Post the deposit through the bank store.
function postDeposit() {
  error.value = ''
  message.value = ''

  const amountInCentavos = Math.round(Number(amount.value) * 100)

  if (!selectedUserId.value) {
    error.value = 'Select the member or organization account.'
    return
  }

  if (
    !Number.isSafeInteger(amountInCentavos) ||
    amountInCentavos <= 0
  ) {
    error.value = 'Enter a valid deposit amount greater than zero.'
    return
  }

  const success = bank.adminDeposit(
    Number(selectedUserId.value),
    amountInCentavos,
    note.value,
  )

  if (!success) {
    error.value =
      'Deposit could not be posted. Check the selected account and try again.'
    return
  }

  message.value =
    'Deposit posted successfully. The account balance and transaction history have been updated.'

  selectedUserId.value = ''
  accountSearch.value = ''
  amount.value = ''
  note.value = ''
  showAccountResults.value = false
}
</script>

<template>
  <div class="admin-notice">
    Verify the cash received before posting a deposit. Select the correct
    active account and confirm the amount before submitting.
  </div>

  <div class="report-metric-grid">
    <article class="admin-metric-card">
      <div class="metric-label">Completed deposits</div>
      <strong>{{ deposits.length }}</strong>
      <small>Successfully posted deposit transactions</small>
    </article>

    <article class="admin-metric-card featured-metric">
      <div class="metric-label">Total deposit volume</div>
      <strong>{{ bank.money(totalDepositValue) }}</strong>
      <small>All recorded completed deposits</small>
    </article>

    <article class="admin-metric-card">
      <div class="metric-label">Organizations depositing</div>
      <strong>{{ organizationDeposits.length }}</strong>
      <small>Organizations with deposit activity</small>
    </article>
  </div>

  <section class="admin-panel deposit-post-panel">
    <div class="admin-panel-heading">
      <div>
        <h2>Post a deposit transaction</h2>
        <p>Search for the account that handed cash to the cashier.</p>
      </div>
    </div>

    <form class="deposit-post-form" @submit.prevent="postDeposit">
      <div class="account-picker">
        <label for="deposit-account-search">
          Search member or organization
        </label>

        <input
          id="deposit-account-search"
          v-model="accountSearch"
          type="search"
          autocomplete="off"
          placeholder="Search name, username, email, or account number"
          aria-controls="deposit-account-results"
          :aria-expanded="showAccountResults"
          @focus="showAccountResults = true"
          @input="
            showAccountResults = true;
            selectedUserId = ''
          "
          @keydown.esc="showAccountResults = false"
        />

        <div
          v-if="showAccountResults"
          id="deposit-account-results"
          class="account-search-results"
          role="listbox"
          aria-label="Matching accounts sorted alphabetically"
        >
          <button
            v-for="user in filteredAccounts"
            :key="user.id"
            type="button"
            class="account-search-option"
            role="option"
            :aria-selected="String(user.id) === selectedUserId"
            @click="chooseAccount(user)"
          >
            <span class="account-option-avatar">
              {{ accountName(user).slice(0, 1).toUpperCase() }}
            </span>

            <span class="account-option-details">
              <strong>{{ accountName(user) }}</strong>
              <small>
                {{ user.accountNumber || 'No account number' }}
                ·
                {{ user.role === 'organization' ? 'Organization' : 'Member' }}
              </small>
            </span>

            <span
              v-if="String(user.id) === selectedUserId"
              class="account-option-check"
            >
              ✓
            </span>
          </button>

          <p
            v-if="filteredAccounts.length === 0"
            class="account-search-empty"
          >
            No matching accounts found.
          </p>
        </div>

        <p v-if="selectedAccount" class="selected-account-note">
          Selected:
          <strong>{{ accountName(selectedAccount) }}</strong>
          · {{ selectedAccount.accountNumber || 'No account number' }}
        </p>
      </div>

      <label>
        Cash received (PHP)
        <input
          v-model="amount"
          type="number"
          min="0.01"
          step="0.01"
          required
          placeholder="0.00"
        />
      </label>

      <label class="reference-field">
        Receipt/reference note (optional)
        <input
          v-model="note"
          maxlength="120"
          placeholder="Receipt number or cashier note"
        />
      </label>

      <p v-if="error" class="deposit-feedback error-text" role="alert">
        {{ error }}
      </p>

      <p v-if="message" class="deposit-feedback success-text" role="status">
        {{ message }}
      </p>

      <button class="btn primary" type="submit">
        Post deposit to account
      </button>
    </form>
  </section>

  <section class="admin-panel">
    <div class="admin-panel-heading">
      <div>
        <h2>Organizations with the highest deposits</h2>
        <p>Ranked by total completed deposit amount.</p>
      </div>
    </div>

    <div
      v-if="organizationDeposits.length"
      class="org-deposit-ranking"
    >
      <div
        v-for="(org, index) in organizationDeposits"
        :key="org.id"
        class="org-deposit-row"
      >
        <div class="org-deposit-info">
          <span class="org-rank">{{ index + 1 }}</span>

          <div>
            <strong>{{ org.name }}</strong>
            <small>
              {{ org.count }} deposit{{ org.count === 1 ? '' : 's' }}
            </small>
          </div>

          <strong>{{ bank.money(org.amount) }}</strong>
        </div>

        <div class="org-deposit-track">
          <span
            :style="{
              width: `${(org.amount / maxOrganizationDeposit) * 100}%`,
            }"
          ></span>
        </div>
      </div>
    </div>

    <p v-else class="muted">
      No completed organization deposits yet.
    </p>
  </section>

  <section class="admin-panel">
    <div class="admin-panel-heading">
      <div>
        <h2>Recent deposit transactions</h2>
        <p>Account holder, amount, date, and receipt reference.</p>
      </div>
    </div>

    <div v-if="recentDeposits.length" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Account holder</th>
            <th>Amount</th>
            <th>Date and time</th>
            <th>Reference</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="tx in recentDeposits" :key="tx.id">
            <td>
              {{
                bank.users.find((user: any) => user.id === tx.userId)
                  ?.organizationName ||
                bank.users.find((user: any) => user.id === tx.userId)
                  ?.fullName ||
                'Unknown account'
              }}
            </td>
            <td>{{ bank.money(tx.amount) }}</td>
            <td>{{ formatDate(tx.date) }}</td>
            <td>{{ tx.reference || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-else class="muted">
      No deposit transactions have been posted.
    </p>
  </section>
</template>

<style scoped>
.deposit-post-panel,
.admin-panel + .admin-panel {
  margin-top: 18px;
}

.deposit-post-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.deposit-post-form label,
.account-picker > label {
  display: grid;
  gap: 8px;
  color: var(--text-secondary, #697469);
  font-size: 13px;
  font-weight: 600;
}

.account-picker {
  position: relative;
  display: grid;
  align-content: start;
  gap: 8px;
  min-width: 0;
}

.account-picker > label {
  display: block;
}

.deposit-post-form input {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  border: 1px solid var(--border, #cfd6d2);
  border-radius: 10px;
  background: var(--surface, #fff);
  color: var(--text, #1f2a24);
  font: inherit;
}

.account-search-results {
  position: absolute;
  z-index: 30;
  top: 72px;
  right: 0;
  left: 0;
  max-height: 260px;
  overflow-y: auto;
  padding: 6px;
  border: 1px solid var(--border, #cfd6d2);
  border-radius: 12px;
  background: var(--surface, #fff);
  box-shadow: 0 12px 28px rgb(0 0 0 / 18%);
}

.account-search-option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text, #1f2a24);
  text-align: left;
  cursor: pointer;
}

.account-search-option:hover,
.account-search-option[aria-selected='true'] {
  background: rgb(4 108 51 / 10%);
}

.account-option-avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 10px;
  background: rgb(4 108 51 / 12%);
  color: var(--primary, #046c33);
  font-weight: 800;
}

.account-option-details {
  display: grid;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.account-option-details strong {
  overflow-wrap: anywhere;
  font-size: 13px;
}

.account-option-details small {
  color: var(--text-secondary, #697469);
  font-size: 11px;
}

.account-option-check {
  color: var(--primary, #046c33);
  font-weight: 900;
}

.account-search-empty {
  margin: 0;
  padding: 14px 10px;
  color: var(--text-secondary, #697469);
  font-size: 12px;
}

.selected-account-note {
  margin: 2px 0 0;
  color: var(--text-secondary, #697469);
  font-size: 11px;
}

.reference-field {
  grid-column: 1 / -1;
}

.deposit-post-form button {
  justify-self: start;
  min-height: 44px;
}

.deposit-feedback {
  grid-column: 1 / -1;
  margin: 0;
}

.error-text {
  color: var(--error, #b3261e);
}

.success-text {
  color: var(--success, #046c33);
}

.org-deposit-ranking {
  display: grid;
  gap: 18px;
}

.org-deposit-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.org-deposit-info > div {
  display: grid;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.org-deposit-info strong {
  overflow-wrap: anywhere;
}

.org-deposit-info small {
  color: var(--text-secondary, #697469);
  font-size: 12px;
}

.org-rank {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: rgb(4 108 51 / 10%);
  color: var(--primary, #046c33);
  font-weight: 800;
}

.org-deposit-track {
  height: 7px;
  margin: 10px 0 0 42px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--border, #cfd6d2);
}

.org-deposit-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--primary, #046c33);
}

@media (max-width: 650px) {
  .deposit-post-form {
    grid-template-columns: 1fr;
  }

  .reference-field {
    grid-column: auto;
  }

  .org-deposit-info {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .org-deposit-info > strong {
    margin-left: 42px;
  }
}
</style>
