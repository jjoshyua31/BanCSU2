
<script setup lang="ts">
// ==================================================
// 1. IMPORTS
// ==================================================
import { RouterLink } from 'vue-router'
import {
  ArrowLeftRight,
  CirclePlus,
  CircleMinus,
  QrCode,
  ScanQrCode,
  History,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-vue-next'

import { useBankStore } from '@/stores/bank'

// ==================================================
// 2. BANK STORE
// ==================================================
const bank = useBankStore()
</script>

<template>
  <section class="page dashboard-page">

    <!-- ==========================================
         DASHBOARD HEADER
    =========================================== -->
    <div class="page-heading">
      <div>
        <span class="eyebrow">YOUR DASHBOARD</span>

        <h1>
          Hello,
          {{ bank.currentUser?.fullName?.split(' ')[0] || 'Member' }}

        </h1>

        <p class="muted">
          A little clarity today. A stronger future tomorrow.
        </p>
      </div>

      <RouterLink to="/profile" class="btn ghost">
        View profile ↗
      </RouterLink>
    </div>


    <!-- ==========================================
         ACCOUNT BALANCE CARD
    =========================================== -->
    <div class="balance-card">

      <div class="balance-top">
        <span class="account-chip">
          {{ bank.currentUser?.accountType }} account
        </span>

        <span>
          ••••
          {{ bank.currentUser?.accountNumber?.slice(-4) || '----' }}
        </span>
      </div>

      <p class="balance-caption">
        Available balance
      </p>

      <div class="balance-amount">
        {{ bank.money(bank.currentUser?.balance || 0) }}
      </div>

      <!-- Deposit and Withdrawal shortcuts -->
      <div class="balance-actions">

        <RouterLink to="/deposit">
          <ArrowDownLeft :size="20" />

          <span>
            Cash in
            <strong>Deposit</strong>
          </span>
        </RouterLink>

        <RouterLink to="/withdraw">
          <ArrowUpRight :size="20" />

          <span>
            Cash out
            <strong>Withdraw</strong>
          </span>
        </RouterLink>

      </div>
    </div>


    <!-- ==========================================
         QUICK SERVICES HEADING
    =========================================== -->
    <div class="services-heading">
      <div>
        <h2>Quick services</h2>

        <p class="muted">
          Everything you need, all in one place
        </p>
      </div>
    </div>


    <!-- ==========================================
         QUICK SERVICES CARDS
    =========================================== -->
    <div class="quick-grid">

      <!-- 1. Transfer -->
      <RouterLink
        to="/transfer"
        class="quick-card green-card"
      >
        <span class="service-icon">
          <ArrowLeftRight :size="24" />
        </span>

        <div class="service-info">
          <strong>Transfer</strong>
          <small>Send money to another account</small>
        </div>

        <ChevronRight class="service-arrow" :size="19" />
      </RouterLink>


      <!-- 2. Deposit -->
      <RouterLink
        to="/deposit"
        class="quick-card"
      >
        <span class="service-icon">
          <CirclePlus :size="24" />
        </span>

        <div class="service-info">
          <strong>Deposit</strong>
          <small>Add money to your account</small>
        </div>

        <ChevronRight class="service-arrow" :size="19" />
      </RouterLink>


      <!-- 3. Withdrawal -->
      <RouterLink
        to="/withdraw"
        class="quick-card"
      >
        <span class="service-icon">
          <CircleMinus :size="24" />
        </span>

        <div class="service-info">
          <strong>Withdrawal</strong>
          <small>Request a cash withdrawal</small>
        </div>

        <ChevronRight class="service-arrow" :size="19" />
      </RouterLink>


      <!-- 4. My QR -->
      <RouterLink
        to="/qr"
        class="quick-card"
      >
        <span class="service-icon">
          <QrCode :size="24" />
        </span>

        <div class="service-info">
          <strong>My QR</strong>
          <small>Show or share your account QR</small>
        </div>

        <ChevronRight class="service-arrow" :size="19" />
      </RouterLink>


      <!-- 5. Scan QR -->
      <RouterLink
        to="/scan-qr"
        class="quick-card green-card"
      >
        <span class="service-icon">
          <ScanQrCode :size="24" />
        </span>

        <div class="service-info">
          <strong>Scan QR</strong>
          <small>Scan a member's QR code</small>
        </div>

        <ChevronRight class="service-arrow" :size="19" />
      </RouterLink>


      <!-- 6. Transaction History -->
      <RouterLink
        to="/history"
        class="quick-card"
      >
        <span class="service-icon">
          <History :size="24" />
        </span>

        <div class="service-info">
          <strong>Transaction history</strong>
          <small>Review recent activity</small>
        </div>

        <ChevronRight class="service-arrow" :size="19" />
      </RouterLink>

    </div>


    <!-- ==========================================
         RECENT TRANSACTIONS
    =========================================== -->
    <section class="card recent-transactions">

      <!-- Section heading -->
      <div class="section-heading">
        <div>
          <h2>Recent transactions</h2>

          <p class="muted">
            Your latest account activity
          </p>
        </div>

        <RouterLink
          to="/history"
          class="text-link"
        >
          View history →
        </RouterLink>
      </div>


      <!-- Transactions available -->
      <div
        v-if="bank.myTransactions.length"
        class="transaction-list"
      >
        <div
          v-for="tx in bank.myTransactions.slice(0, 5)"
          :key="tx.id"
          class="transaction-row"
        >

          <!-- Transaction type icon -->
          <span class="tx-icon">
            {{
              tx.type === 'Deposit'
                ? '↓'
                : tx.type === 'Withdrawal'
                  ? '↑'
                  : '⇄'
            }}
          </span>


          <!-- Transaction details -->
          <div class="tx-info">
            <strong>{{ tx.description }}</strong>

            <small>
              {{ tx.type }} ·
              {{ new Date(tx.date).toLocaleDateString() }}
            </small>
          </div>


          <!-- Transaction amount -->
          <strong
            :class="
              tx.type === 'Deposit'
                ? 'positive'
                : 'negative'
            "
          >
            {{ tx.type === 'Deposit' ? '+' : '−' }}{{ bank.money(tx.amount) }}
          </strong>


          <!-- Transaction status -->
          <span class="status completed">
            {{ tx.status }}
          </span>

        </div>
      </div>


      <!-- Empty transaction state -->
      <div
        v-else
        class="empty-state"
      >
        No transactions yet. Make your first transfer or deposit.
      </div>

    </section>

  </section>
</template>
