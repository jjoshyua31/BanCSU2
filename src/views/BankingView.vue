
<script setup lang="ts">
import {
  computed,
  ref,
  nextTick,
  onBeforeUnmount,
  provide,
} from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { Html5Qrcode } from 'html5-qrcode'
import { useMemberStore } from '@/stores/member'

import MemberMoneyFeature from '@/views/member/features/MemberMoneyFeature.vue'
import MemberHistoryFeature from '@/views/member/features/MemberHistoryFeature.vue'
import MemberQrFeature from '@/views/member/features/MemberQrFeature.vue'
import MemberScanFeature from '@/views/member/features/MemberScanFeature.vue'
import MemberLoanFeature from '@/views/member/features/MemberLoanFeature.vue'
import MemberProfileFeature from '@/views/member/features/MemberProfileFeature.vue'

const props = defineProps<{ page: string }>()

const bank = useMemberStore()
const route = useRoute()
const router = useRouter()

const amount = ref('')

const recipient = ref(
  typeof route.query.recipient === 'string'
    ? route.query.recipient
    : '',
)

const note = ref('')
const pin = ref('')
const purpose = ref('School expenses')
const term = ref('12')
const fullName = ref(bank.currentUser?.fullName || '')
const email = ref(bank.currentUser?.email || '')
const message = ref('')
const error = ref('')
const scanMessage = ref('')
const scannerActive = ref(false)
const isStartingScanner = ref(false)

let scanner: Html5Qrcode | null = null

const titles: Record<string, string> = {
  transfer: 'Transfer funds',
  deposit: 'Deposit money',
  withdraw: 'Withdraw money',
  history: 'Transaction history',
  qr: 'My QR',
  scan: 'Scan QR',
  loan: 'Loan center',
  profile: 'My profile',
}

const pageTitle = computed(
  () => titles[props.page] || 'BanCSU',
)

// =========================================================
// TRANSFER, DEPOSIT, AND WITHDRAWAL
// =========================================================

const phone = ref(bank.currentUser?.phone || '')
const pinReady = ref<boolean>()
const confirmPin = ref('')
if (props.page === 'profile') {
  bank.request<{configured:boolean}>('/pin')
    .then(r => { pinReady.value = r.configured })
    .catch(() => { error.value = 'Could not check PIN setup.' })
}
async function save(path:string, data:object, success:string, method?:'PATCH') {
  if (bank.busy) return false
  bank.busy = true
  error.value = message.value = ''
  const currentPath = route.path
  try {
    await bank.request(path,data,method)
    message.value = success
    if (currentPath === route.path) {
      try { await bank.load(currentPath) }
      catch { message.value += ' Refresh to update your account details.' }
    }
    return true
  } catch(e) {
    error.value = e instanceof TypeError ? 'Connection interrupted. Check activity before retrying.'
      : e instanceof Error ? e.message : 'Request failed.'
    return false
  } finally { bank.busy = false }
}
async function setupPin() {
  if (pin.value !== confirmPin.value) { error.value = 'The PINs do not match.'; return }
  if (await save('/pin',{pin:pin.value},'Transaction PIN saved.')) pinReady.value = true
  pin.value = confirmPin.value = ''
}
async function submitMoney() {
  if (bank.busy) return
  const value = Number(amount.value)
  if (!Number.isFinite(value) || value <= 0) { error.value = 'Enter a positive amount.'; return }
  const data = { amount:value, note:note.value.trim() }
  let ok = false
  if (props.page === 'transfer') {
    const account = recipient.value.trim().toUpperCase()
    bank.busy = true
    let holder: string
    try {
      const match = await bank.request<{holder:string}>('/accounts/lookup/'+encodeURIComponent(account))
      holder = match.holder
    } catch(e) {
      error.value = e instanceof Error ? e.message : 'Check the recipient account.'
      return
    } finally { bank.busy = false }
    if (route.path !== '/transfer' || !window.confirm('Send '+bank.money(value)+' to '+holder+' ('+account+')?')) return
    ok = await save('/transfers',{...data,toAccountNumber:account,pin:pin.value},'Transfer completed.')
  } else if (props.page === 'withdraw') {
    ok = await save('/withdrawals',{...data,pin:pin.value},'Withdrawal submitted for administrator approval.')
  } else if (props.page === 'deposit') {
    ok = await save('/deposits',data,'Deposit submitted for administrator approval.')
  }
  pin.value = ''
  if (ok) amount.value = recipient.value = note.value = ''
}
async function applyLoan() {
  if (await save('/loans',{ amount:Number(amount.value), termMonths:Number(term.value), purpose:purpose.value },
    'Loan application submitted for review.')) amount.value = ''
}
async function saveProfile() {
  await save('/profile',{fullName:fullName.value.trim(),phone:phone.value.trim()},'Profile updated.', 'PATCH')
}

async function copyAccount() {
  const accountNumber = bank.currentUser?.accountNumber

  if (!accountNumber) {
    message.value = ''
    error.value = 'Your account number is unavailable.'
    return
  }

  try {
    await navigator.clipboard.writeText(accountNumber)

    message.value =
      'Account number copied successfully.'

    error.value = ''
  } catch {
    message.value = ''

    error.value =
      'Unable to copy. Please copy your account number manually.'
  }
}

// =========================================================
// QR CODE
// =========================================================

const qrPayload = computed(() =>
  JSON.stringify({
    app: 'BanCSU',
    version: 1,
    accountNumber: bank.currentUser?.accountNumber,

  }),
)

function saveQr() {
  const svg = document.querySelector(
    '#bancsu-own-qr svg',
  ) as SVGElement | null

  if (!svg) {
    error.value = 'QR code is not ready yet.'
    return
  }

  const source =
    new XMLSerializer().serializeToString(svg)

  const blob = new Blob([source], {
    type: 'image/svg+xml;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'bancsu-payment-qr.svg'
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// =========================================================
// QR SCANNER
// =========================================================

async function startScanner() {
  if (isStartingScanner.value || scannerActive.value) {
    return
  }

  isStartingScanner.value = true
  scanMessage.value = 'Preparing camera...'

  await nextTick()

  const reader = document.getElementById(
    'bancsu-qr-reader',
  )

  if (!reader) {
    scanMessage.value =
      'Scanner area not found. Please leave this page and open Scan QR again.'

    isStartingScanner.value = false
    return
  }

  try {
    await stopScanner()

    scanMessage.value =
      'Requesting camera access. Please allow access if Chrome asks.'

    const { Html5Qrcode } = await import('html5-qrcode')
    if (route.path !== '/scan-qr') return
    const qrScanner = new Html5Qrcode(
      'bancsu-qr-reader',
    )

    scanner = qrScanner

    await qrScanner.start(
      { facingMode: 'environment' },
      {
        fps: 10,
        qrbox: { width: 230, height: 230 },
        aspectRatio: 1,
      },
      (decodedText) => {
        void handleScannedCode(decodedText)
      },
      () => {
        // A QR code may not be detected in every video frame.
      },
    )

    scannerActive.value = true

    scanMessage.value =
      'Camera is active. Point it at a BanCSU account QR code.'

    error.value = ''
  } catch (err) {
    console.error('BanCSU QR camera error:', err)

    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop()
        }

        await scanner.clear()
      } catch (cleanupError) {
        console.warn(
          'Scanner cleanup:',
          cleanupError,
        )
      }
    }

    scanner = null
    scannerActive.value = false

    const details =
      err instanceof Error
        ? err.message
        : String(err)

    if (/permission|denied|notallowed/i.test(details)) {
      scanMessage.value =
        'Camera permission was denied. Click the icon beside the address bar, allow Camera access, then try again.'
    } else if (
      /notfound|no camera|devicesnotfound/i.test(details)
    ) {
      scanMessage.value =
        'No available camera was found. Connect or enable a camera, then try again.'
    } else if (
      /notreadable|could not start video source|trackstart/i.test(details)
    ) {
      scanMessage.value =
        'The camera may be in use by another application. Close other camera apps and try again.'
    } else {
      scanMessage.value =
        `Unable to start the camera (${details}). Check camera permission and try again.`
    }
  } finally {
    isStartingScanner.value = false
  }
}

async function stopScanner() {
  const currentScanner = scanner

  if (!currentScanner) {
    scannerActive.value = false
    return
  }

  try {
    if (currentScanner.isScanning) {
      await currentScanner.stop()
    }
  } catch (err) {
    console.warn(
      'Unable to stop camera cleanly:',
      err,
    )
  }

  try {
    await currentScanner.clear()
  } catch (err) {
    console.warn(
      'Unable to clear scanner:',
      err,
    )
  }

  if (scanner === currentScanner) {
    scanner = null
  }

  scannerActive.value = false
}

// =========================================================
// HANDLE SCANNED QR
// =========================================================

async function handleScannedCode(decoded: string) {
  let account = ''

  try {
    const data = JSON.parse(decoded)

    if (
      data?.app === 'BanCSU' &&
      data?.version === 1 &&
      typeof data.accountNumber === 'string'
    ) {
      account = data.accountNumber
    }
  } catch {
    // Also accept a QR containing only a numeric account number.
    if (/^(?:BCSU-)?\d{6,20}$/i.test(decoded.trim())) {
      account = decoded.trim()
    }
  }

  if (!account) {
    scanMessage.value =
      'This is not a supported BanCSU account QR. Try scanning another code.'
    return
  }

  await stopScanner()

  scanMessage.value =
    'QR detected. Opening the transfer form...'

  await router.push({
    path: '/transfer',
    query: { recipient: account },
  })
}

// =========================================================
// CLEAN UP
// =========================================================

onBeforeUnmount(() => {
  void stopScanner()
})

// =========================================================
// PROVIDE SHARED BANKING FEATURE CONTEXT
// =========================================================

provide('bankingFeatureContext', {
  bank,
  page: computed(() => props.page),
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
  saveProfile, save, phone, setupPin, pinReady, confirmPin,
  copyAccount,
  qrPayload,
  saveQr,
  startScanner,
  stopScanner,
  handleScannedCode,
})
</script>

<template>
  <section class="page">
    <div class="page-heading">
      <div>
        <span class="eyebrow">MEMBER SERVICES</span>

        <h1>{{ pageTitle }}</h1>

        <p class="muted">
          {{
            page === 'history'
              ? 'Review completed activity on your account.'
              : 'Securely manage your BanCSU account.'
          }}
        </p>
      </div>

      <RouterLink to="/home" class="btn ghost">
        ← Dashboard
      </RouterLink>
    </div>

    <div
      v-if="message"
      class="notice success"
      role="status"
    >
      ✓ {{ message }}
    </div>

    <div
      v-if="error"
      class="notice error"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- TRANSFER, DEPOSIT AND WITHDRAWAL -->
    <MemberMoneyFeature
      v-if="['transfer', 'deposit', 'withdraw'].includes(page)"
    />

    <!-- TRANSACTION HISTORY -->
    <MemberHistoryFeature
      v-else-if="page === 'history'"
    />

    <!-- MY QR -->
    <MemberQrFeature
      v-else-if="page === 'qr'"
    />

    <!-- SCAN QR -->
    <MemberScanFeature
      v-else-if="page === 'scan'"
    />

    <!-- LOAN -->
    <MemberLoanFeature
      v-else-if="page === 'loan'"
    />

    <!-- PROFILE -->
    <MemberProfileFeature
      v-else-if="page === 'profile'"
    />
  </section>
</template>
