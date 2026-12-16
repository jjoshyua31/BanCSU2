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

      <div class="qr-identity">
        <span class="avatar large-avatar">
          {{ bank.currentUser?.fullName?.slice(0, 1) }}
        </span>

        <h2>{{ bank.currentUser?.fullName }}</h2>

        <p class="muted">
          {{ bank.currentUser?.accountType }} ·
          ••••{{ bank.currentUser?.accountNumber?.slice(-4) }}
        </p>
      </div>

      <div id="bancsu-own-qr" class="real-qr">
        <QRCode render-as="svg" :value="qrPayload" :size="260" level="H" />
      </div>

      <p class="muted">
        Account number:
        <strong>{{ bank.currentUser?.accountNumber }}</strong>
      </p>

      <div class="button-row">
        <button class="btn ghost" type="button" @click="saveQr">
          Download QR code
        </button>

        <button class="btn primary" type="button" @click="copyAccount">
          Copy account
        </button>
      </div>

      <p class="help-text">
        This QR contains your BanCSU account identifier only.
        It does not contain your password, PIN, or balance.
      </p>

</template>
