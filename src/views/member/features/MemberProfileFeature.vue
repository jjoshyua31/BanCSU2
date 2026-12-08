<script setup lang="ts">
import { inject } from 'vue'
import { RouterLink } from 'vue-router'
import QRCode from 'qrcode.vue'

const {
  bank,
  page,
  amount,
  recipient,
  note,
  pin,
  purpose,
  term,
  fullName,
  email,
  message,
  error,
  scanMessage,
  scannerActive,
  isStartingScanner,
  submitMoney,
  applyLoan,
  saveProfile,
  copyAccount,
  qrPayload,
  saveQr,
  startScanner,
  stopScanner,
  handleScannedCode
} = inject<any>('bankingFeatureContext')!
</script>

<template>

      <div class="profile-head">
        <span class="avatar profile-avatar">
          {{ bank.currentUser?.fullName?.slice(0, 1) }}
        </span>

        <div>
          <h2>{{ bank.currentUser?.fullName }}</h2>
          <p class="muted">
            Member account · {{ bank.currentUser?.accountNumber }}
          </p>
        </div>
      </div>

      <form @submit.prevent="saveProfile">
        <label>
          Full name
          <input v-model="fullName" required />
        </label>

        <label>
          Email address
          <input v-model="email" type="email" required />
        </label>

        <label>
          Username
          <input :value="bank.currentUser?.username" disabled />
        </label>

        <label>
          Account number
          <input :value="bank.currentUser?.accountNumber" disabled />
        </label>

        <button class="btn primary full" type="submit">
          Save changes
        </button>
      </form>

</template>
