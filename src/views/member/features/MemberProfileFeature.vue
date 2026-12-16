<script setup lang="ts">
import { inject } from 'vue'
import { useRouter } from 'vue-router'
import { clearSession } from '@/lib/adminSession'
const router = useRouter()
function leave() {
  clearSession()
  void router.replace('/')
}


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
  saveProfile, phone, pinReady, setupPin, confirmPin,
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
            {{ bank.currentUser?.accountType }} account · {{ bank.currentUser?.accountNumber }}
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
          <input v-model="email" type="email" readonly />
        </label>

        <label>
          Phone (optional)
          <input v-model="phone" maxlength="30" />
        </label>

        <label>
          Account number
          <input :value="bank.currentUser?.accountNumber" disabled />
        </label>

        <button class="btn primary full" :disabled="bank.busy" type="submit">
          Save changes
        </button>
      </form>

      <form v-if="pinReady === false" @submit.prevent="setupPin">
        <h3>Set your transaction PIN</h3>
        <p class="muted">Choose six digits for transfers, withdrawals and loan payments. Keep your PIN private.</p>
        <label>New PIN<input v-model="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password" required /></label>
        <label>Confirm PIN<input v-model="confirmPin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password" required /></label>
        <button class="btn primary full" :disabled="bank.busy" type="submit">Set PIN</button>
      </form>
      <p v-else-if="pinReady" class="muted">Your transaction PIN is set.</p>
      <button class="btn ghost full" @click="leave" type="button">Sign out</button>
</template>
