
<script setup lang="ts">
// ==========================================
// IMPORTS
// ==========================================
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useBankStore } from '@/stores/bank'

// ==========================================
// ROUTER AND STORE
// ==========================================
const route = useRoute()
const router = useRouter()
const bank = useBankStore()

// ==========================================
// ACCOUNT TYPE
// ==========================================
const adminLogin = computed(() => route.meta.adminLogin === true)

const role = computed<'member' | 'organization' | 'admin'>(() => {
  if (adminLogin.value) {
    return 'admin'
  }

  return route.query.type === 'organization'
    ? 'organization'
    : 'member'
})

// ==========================================
// LOGIN FORM
// ==========================================
const username = ref(
  adminLogin.value
    ? 'admin'
    : route.query.type === 'organization'
      ? ''
      : 'wonwoo.jeon',
)

const password = ref(
  adminLogin.value
    ? 'admin123'
    : route.query.type === 'organization'
      ? ''
      : 'password',
)

const otp = ref('')
const otpStep = ref(false)
const showPassword = ref(false)
const error = ref('')

// ==========================================
// PAGE TEXT
// ==========================================
const heading = computed(() => {
  if (role.value === 'admin') {
    return 'Administrator login'
  }

  if (role.value === 'organization') {
    return 'Organization login'
  }

  return 'Welcome back'
})

const brandHeading = computed(() =>
  role.value === 'admin'
    ? 'Tools for responsible banking.'
    : 'Banking that moves with you.',
)

const brandDescription = computed(() =>
  role.value === 'admin'
    ? 'Review requests, support members, and monitor banking operations from one place.'
    : 'Manage your account, make transfers, and keep track of your financial journey.',
)

// ==========================================
// LOGIN SUBMISSION
// ==========================================
function submit() {
  error.value = ''

  const result = bank.login(
    username.value,
    password.value,
    role.value,
    otpStep.value ? otp.value : undefined,
  )

  // Request OTP when required
  if (result === 'otp-required') {
    otpStep.value = true
    return
  }

  // Display login errors
  if (result !== 'success') {
    error.value =
      bank.authError ||
      (result === 'locked'
        ? 'Account temporarily locked. Try again later.'
        : result === 'role-mismatch'
          ? 'Choose the account type matching your account.'
          : result === 'otp-invalid'
            ? 'OTP is incorrect.'
            : 'Login failed. Check your details.')

    return
  }

  // Redirect after successful login
  router.push(bank.isAdmin ? '/admin' : '/home')
}

// ==========================================
// RETURN TO PASSWORD LOGIN
// ==========================================
function backToLogin() {
  otpStep.value = false
  otp.value = ''
  error.value = ''
}
</script>

<template>
  <main
    class="login-layout"
    :class="{ 'admin-login-layout': adminLogin }"
  >

    <!-- ======================================
         BRANDING SECTION
    ======================================= -->
    <section class="login-brand">

      <!-- BanCSU Logo -->
      <RouterLink to="/" class="brand large">
        <img
          src="/BanCSULogo.png"
          alt="BanCSU logo"
          class="brand-logo"
        />

        <span>BanCSU</span>
      </RouterLink>

      <!-- Brand Slogan -->
      <p class="eyebrow">
        YOUR MONEY. YOUR FUTURE.
      </p>

      <!-- Brand Heading -->
      <h1>
        {{ brandHeading }}
      </h1>

      <!-- Brand Description -->
      <p>
        {{ brandDescription }}
      </p>

      <!-- Decorative Element -->
      <div class="login-orb" aria-hidden="true">
        ₱
      </div>

    </section>


    <!-- ======================================
         LOGIN FORM SECTION
    ======================================= -->
    <section class="login-panel">
      <div class="form-card">

        <!-- Back Navigation -->
        <RouterLink to="/" class="back-link">
          ← Change account type
        </RouterLink>

        <!-- Account Type Label -->
        <span class="pill">
          {{
            role === 'admin'
              ? 'ADMIN ACCESS · DESKTOP'
              : role === 'organization'
                ? 'ORGANIZATION ACCESS · MOBILE'
                : 'MEMBER ACCESS · MOBILE'
          }}
        </span>

        <!-- Form Heading -->
        <h2>
          {{ otpStep ? 'Verify your sign-in' : heading }}
        </h2>

        <p class="muted">
          {{
            otpStep
              ? 'Enter the six-digit one-time password.'
              : 'Sign in to continue to BanCSU.'
          }}
        </p>


        <!-- ====================================
             LOGIN FORM
        ===================================== -->
        <form @submit.prevent="submit">

          <!-- Username and Password -->
          <template v-if="!otpStep">

            <label>
              Username or email

              <input
                v-model="username"
                type="text"
                required
                autocomplete="username"
                placeholder="Enter username or email"
              />
            </label>

            <label>
              Password

              <div class="password-field">
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  autocomplete="current-password"
                  placeholder="Enter password"
                />

                <button
                  type="button"
                  class="text-button"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? 'Hide' : 'Show' }}
                </button>
              </div>
            </label>

          </template>


          <!-- OTP Verification -->
          <label v-else>
            One-time password (OTP)

            <input
              v-model="otp"
              type="text"
              inputmode="numeric"
              pattern="[0-9]{6}"
              maxlength="6"
              autocomplete="one-time-code"
              required
              placeholder="Enter 6-digit code"
            />
          </label>


          <!-- Error Message -->
          <p
            v-if="error"
            class="error-text"
            role="alert"
          >
            {{ error }}
          </p>


          <!-- Submit Button -->
          <button
            class="btn primary full"
            type="submit"
          >
            {{ otpStep ? 'Verify and sign in' : 'Continue' }}
            <span aria-hidden="true">→</span>
          </button>


          <!-- Back to Password Login -->
          <button
            v-if="otpStep"
            class="btn ghost full"
            type="button"
            @click="backToLogin"
          >
            Back to login
          </button>

        </form>


        <!-- ====================================
             DEMO CREDENTIALS
        ===================================== -->
        <div class="demo-note">
          <strong>Your credentials</strong>

          <template v-if="role === 'admin'">
            <br />
            Username: <code>admin</code>
            <br />
            Password: <code>admin123</code>
          </template>

          <template v-else-if="role === 'member'">
            <br />
            Username: <code>wonwoo.jeon</code>
            <br />
            Password: <code>password</code>
          </template>

          <template v-else>
            <br />
            Register an organization first, then sign in after admin approval.
          </template>

          <template v-if="otpStep || role !== 'admin'">
            <br />
            Demo OTP: <code>123456</code>
          </template>

          <br />
          Demo PIN for transfers/withdrawals:
          <code>123456</code>
        </div>


        <!-- ====================================
             REGISTRATION LINK
        ===================================== -->
        <p
          v-if="role !== 'admin' && !otpStep"
          class="form-foot"
        >
          New to BanCSU?

          <RouterLink
            :to="{ path: '/register', query: { type: role } }"
          >
            {{ role === 'organization' ? 'Register organization' : 'Create account' }}
          </RouterLink>
        </p>


        <!-- Administrator Login Link -->
        <p
          v-if="!otpStep"
          class="form-foot"
        >
          <RouterLink :to="adminLogin ? '/' : '/admin/login'">
            {{
              adminLogin
                ? 'Choose another account type'
                : 'Administrator login'
            }}
          </RouterLink>
        </p>


        <!-- Demo Security Notice -->
        <p class="security-note">

        </p>

      </div>
    </section>
  </main>
</template>
