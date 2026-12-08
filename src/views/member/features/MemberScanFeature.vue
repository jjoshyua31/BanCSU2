
<script setup lang="ts">
import { inject } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const {
  recipient,
  scanMessage,
  scannerActive,
  isStartingScanner,
  startScanner,
  stopScanner,
} = inject<any>('bankingFeatureContext')!

function continueToTransfer() {
  const accountNumber = String(recipient.value || '').trim()

  if (!accountNumber) {
    return
  }

  router.push({
    path: '/transfer',
    query: { recipient: accountNumber },
  })
}
</script>

<template>
  <section class="scan-feature">
    <div class="scan-brand-mark" aria-hidden="true">
      <span class="scan-corner scan-corner-tl"></span>
      <span class="scan-corner scan-corner-tr"></span>
      <span class="scan-corner scan-corner-bl"></span>
      <span class="scan-corner scan-corner-br"></span>

      <img
        src="/images/BanCSULogo.png"
        alt="BanCSU logo"
        class="scan-brand-logo"
      />
    </div>

    <h2>Scan a BanCSU QR</h2>

    <p class="muted scan-description">
      Start the camera and scan a BanCSU account QR to fill the
      recipient on the transfer form.
    </p>

    <div id="bancsu-qr-reader" class="qr-reader"></div>

    <p class="scan-status" role="status" aria-live="polite">
      {{ scanMessage || 'Click Start Camera to begin scanning.' }}
    </p>

    <div class="button-row">
      <button
        v-if="!scannerActive"
        class="btn primary"
        type="button"
        :disabled="isStartingScanner"
        @click="startScanner"
      >
        {{ isStartingScanner ? 'Starting camera...' : 'Start Camera' }}
      </button>

      <button
        v-else
        class="btn ghost"
        type="button"
        @click="stopScanner"
      >
        Stop Camera
      </button>
    </div>

    <div class="scan-manual">
      <label for="manual-account-number">
        Or enter an account number manually
      </label>

      <input
        id="manual-account-number"
        v-model="recipient"
        type="text"
        autocomplete="off"
        placeholder="BanCSU account number"
        @keydown.enter.prevent="continueToTransfer"
      />

      <button
        class="btn primary continue-button"
        type="button"
        @click="continueToTransfer"
      >
        Continue to transfer →
      </button>
    </div>
  </section>
</template>

<style scoped>
.scan-feature {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
}

.scan-brand-mark {
  position: relative;
  display: grid;
  place-items: center;
  width: 104px;
  height: 104px;
  margin: 28px auto 22px;
  border-radius: 24px;
  background: linear-gradient(
    145deg,
    rgb(31 157 85 / 16%),
    rgb(31 157 85 / 4%)
  );
  box-shadow: inset 0 0 0 1px rgb(31 157 85 / 20%);
}

.scan-brand-logo {
  display: block;
  width: 70px;
  height: 70px;
  object-fit: contain;
  filter: drop-shadow(0 5px 12px rgb(0 0 0 / 18%));
}

.scan-corner {
  position: absolute;
  width: 19px;
  height: 19px;
  border-color: var(--primary, #1f9d55);
  border-style: solid;
}

.scan-corner-tl {
  top: 9px;
  left: 9px;
  border-width: 3px 0 0 3px;
  border-top-left-radius: 5px;
}

.scan-corner-tr {
  top: 9px;
  right: 9px;
  border-width: 3px 3px 0 0;
  border-top-right-radius: 5px;
}

.scan-corner-bl {
  bottom: 9px;
  left: 9px;
  border-width: 0 0 3px 3px;
  border-bottom-left-radius: 5px;
}

.scan-corner-br {
  right: 9px;
  bottom: 9px;
  border-width: 0 3px 3px 0;
  border-bottom-right-radius: 5px;
}

.scan-description {
  max-width: 620px;
  margin: 0 auto;
  line-height: 1.7;
  text-align: center;
}

.qr-reader {
  width: 100%;
  max-width: 420px;
  margin: 20px auto 0;
}

.scan-status {
  margin: 18px auto;
  color: var(--text-secondary, #9db0a3);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.button-row {
  display: flex;
  justify-content: center;
  margin: 18px auto;
}

.button-row button {
  min-height: 44px;
}

.scan-manual {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  width: 100%;
  max-width: 420px;
  margin: 24px auto 0;
  text-align: center;
}

.scan-manual label {
  display: block;
  color: var(--text-secondary, #9db0a3);
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.scan-manual input {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  padding: 11px 12px;
  border: 1px solid var(--border, #2d3b32);
  border-radius: 10px;
  outline: none;
  background: var(--surface, #18211b);
  color: var(--text, #e8efe9);
  font: inherit;
  text-align: left;
}

.scan-manual input:focus {
  border-color: var(--primary, #1f9d55);
  box-shadow: 0 0 0 3px rgb(31 157 85 / 15%);
}

.continue-button {
  width: 100%;
  min-height: 44px;
  justify-self: center;
}

@media (max-width: 600px) {
  .scan-brand-mark {
    width: 92px;
    height: 92px;
  }

  .scan-brand-logo {
    width: 62px;
    height: 62px;
  }

  .scan-manual {
    max-width: 100%;
  }
}
</style>
