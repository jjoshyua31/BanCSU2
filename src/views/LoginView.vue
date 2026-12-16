<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { clearSession } from '@/lib/adminSession'

import GoogleButton from './GoogleButton.vue'
import { api, sessionKey, type Session } from '@/lib/memberApi'

const route = useRoute()
const router = useRouter()


// Account type
const adminLogin = computed(() => route.meta.adminLogin === true)

const role = computed<'member' | 'organization' | 'admin'>(() => {
  if (adminLogin.value) return 'admin'

  return route.query.type === 'organization'
    ? 'organization'
    : 'member'
})

// Login form
const username = ref('')
const password = ref('')


const showPassword = ref(false)
const error = ref(route.query.check ? 'Could not verify your session. Check your API connection.' : route.query.expired ? 'Session expired. Please sign in again.' : '')

// Page headings
const heading = computed(() => {
  if (role.value === 'admin') return 'Administrator login'
  if (role.value === 'organization') return 'Organization login'
  return 'Welcome back'
})

const brandHeading = computed(() =>
  role.value === 'admin'
    ? 'Tools for responsible banking.'
    : role.value === 'organization'
      ? 'Banking for your organization.'
      : 'Banking that moves with you.',
)

const brandDescription = computed(() =>
  role.value === 'admin'
    ? 'Review requests, support members, and monitor banking operations from one place.'
    : role.value === 'organization'
      ? 'Manage your organization account, monitor transactions, and keep track of your funds.'
      : 'Manage your account, make transfers, and keep track of your financial journey.',
)

const busy = ref(false)
async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  clearSession()
  try {
    const result = await api<Session>('/auth/login', { email: username.value.trim(), password: password.value })
    if (result.user.role !== role.value || result.user.status !== 'active')
      throw new Error('Use the correct account type with an approved account.')
    sessionStorage.setItem(sessionKey, result.token)
    await router.replace(adminLogin.value ? '/admin/organizations' : '/home')
  } catch (e) { error.value = e instanceof Error ? e.message : 'Login failed.' }
  finally { busy.value = false }
}
</script>

<template>
  <main
    class="login-layout"
    :class="[
      { 'admin-login-layout': adminLogin },
      `${role}-login-layout`,
    ]"
  >
    <!-- LEFT: BRANDING SECTION -->
    <section class="login-brand">
      <RouterLink to="/" class="brand large">
        <img
          src="/BanCSULogo.png"
          alt="BanCSU logo"
          class="brand-logo"
        />
        <span>BanCSU</span>
      </RouterLink>

      <p class="eyebrow">
        YOUR MONEY. YOUR FUTURE.
      </p>

      <h1>{{ brandHeading }}</h1>

      <p class="brand-description">
        {{ brandDescription }}
      </p>

      <div class="login-orb" aria-hidden="true">
        ₱
      </div>
    </section>

    <!-- RIGHT: LOGIN FORM -->
    <section class="login-panel">
      <div class="form-card">
        <RouterLink to="/" class="back-link">
          ← Change account type
        </RouterLink>

        <span class="pill">
          {{
            role === 'admin'
              ? 'ADMIN ACCESS · DESKTOP'
              : role === 'organization'
                ? 'ORGANIZATION ACCESS · MOBILE'
                : 'MEMBER ACCESS · MOBILE'
          }}
        </span>

        <h2>
          {{ heading }}
        </h2>
        <p class="muted">Sign in to continue to BanCSU.</p>
        <p v-if="route.query.pending && !adminLogin" role="status">Registration received. Wait for administrator approval before signing in.</p>
        <GoogleButton v-if="role === 'member'" intent="login" />
        <form @submit.prevent="submit">
          <!-- USERNAME AND PASSWORD -->

            <label>
              Email

              <input
                v-model="username"
                type="email"
                required
                autocomplete="username"
                placeholder="Enter email"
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
                  :aria-label="
                    showPassword ? 'Hide password' : 'Show password'
                  "
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? 'Hide' : 'Show' }}
                </button>
              </div>
            </label>
          <!-- ERROR MESSAGE -->
          <p
            v-if="error"
            class="error-text"
            role="alert"
          >
            {{ error }}
          </p>

          <!-- SUBMIT -->
          <button
            class="btn primary full"
            type="submit" :disabled="busy"
          >
            {{ busy ? 'Signing in…' : 'Continue' }}
            <span aria-hidden="true">→</span>
          </button>

        </form>




        <!-- REGISTRATION -->
        <p
          v-if="role !== 'admin'"
          class="form-foot"
        >
          New to BanCSU?

          <RouterLink
            :to="{ path: '/register', query: { type: role } }"
          >
            {{
              role === 'organization'
                ? 'Register organization'
                : 'Create account'
            }}
          </RouterLink>
        </p>

        <!-- ACCOUNT NAVIGATION -->
        <p class="form-foot">
          <RouterLink :to="adminLogin ? '/' : '/admin/login'">
            {{
              adminLogin
                ? 'Choose another account type'
                : 'Administrator login'
            }}
          </RouterLink>
        </p>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* =========================================
   FULL-PAGE CAMPUS BACKGROUND
========================================= */

.login-layout {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  overflow: hidden;

  background-color: #153b28;

  background-image:
    linear-gradient(
      90deg,
      rgba(14, 43, 27, 0.99) 0%,
      rgba(14, 43, 27, 0.96) 25%,
      rgba(14, 43, 27, 0.88) 39%,
      rgba(14, 43, 27, 0.65) 51%,
      rgba(14, 43, 27, 0.34) 66%,
      rgba(14, 43, 27, 0.16) 82%,
      rgba(14, 43, 27, 0.20) 100%
    ),
    url('/images/csu-campus.webp');

  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}

/* Both columns share the same background.
   Remove their opaque panel backgrounds. */
.login-layout .login-brand,
.login-layout .login-panel {
  position: relative;
  z-index: 1;
  background: transparent;
}

/* =========================================
   LEFT BRANDING
========================================= */

.login-layout .login-brand {
  color: #f1f7f2;
}

.login-layout .login-brand h1 {
  color: #f1f7f2;
  text-wrap: balance;
}

.login-layout .login-brand .eyebrow {
  color: #a6c8b0;
}

.login-layout .login-brand .brand-description {
  color: #c0d3c6;
  line-height: 1.8;
  max-width: 440px;
}

/* Decorative currency symbol */
.login-layout .login-orb {
  border-color: rgba(99, 192, 128, 0.22);
  color: rgba(80, 175, 111, 0.12);
}

/* =========================================
   RIGHT LOGIN PANEL
========================================= */

.login-layout .login-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}

.login-layout .form-card {
  width: 100%;
  max-width: 460px;
  color: #f1f5f2;

  background: rgba(15, 29, 21, 0.84);
  border: 1px solid rgba(202, 228, 208, 0.20);
  border-radius: 20px;
  padding: 30px;

  box-shadow: 0 18px 55px rgba(0, 0, 0, 0.18);

  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.login-layout .form-card h2 {
  color: #f5f8f5;
}

.login-layout .form-card .muted {
  color: #b1c4b6;
  line-height: 1.6;
}

.login-layout .back-link {
  color: #65d995;
}

.login-layout .pill {
  border-color: rgba(90, 206, 133, 0.20);
}

/* =========================================
   INPUT FIELDS
========================================= */

.login-layout .form-card label {
  color: #d5e3d9;
}

.login-layout .form-card input {
  color: #f4f8f5;
  background: rgba(7, 19, 12, 0.66);
  border-color: rgba(192, 220, 199, 0.25);
}

.login-layout .form-card input::placeholder {
  color: #8ea596;
}

.login-layout .form-card input:focus {
  border-color: #4bca80;
  outline: 2px solid rgba(75, 202, 128, 0.18);
  outline-offset: 1px;
}

.login-layout .text-button {
  color: #65d995;
}

.login-layout .btn.primary {
  background: #159b53;
  border-color: #159b53;
  color: #ffffff;
}

.login-layout .btn.primary:hover {
  background: #118747;
  border-color: #118747;
}

.login-layout .btn.ghost {
  color: #e2eee5;
  border-color: rgba(192, 220, 199, 0.25);
}

/* =========================================
   CREDENTIALS PANEL
========================================= */

.login-layout .demo-note {
  color: #afc2b4;
  background: rgba(220, 240, 226, 0.06);
  border: 1px solid rgba(192, 220, 199, 0.17);
  border-radius: 12px;
  padding: 14px;
  line-height: 1.8;
}

.login-layout .demo-note strong {
  color: #f1f7f2;
}

.login-layout .demo-note code {
  color: #a5e8ba;
}

.login-layout .form-foot {
  color: #c0d3c6;
}

.login-layout .form-foot a {
  color: #65d995;
}

.login-layout .form-foot a:hover {
  color: #a4f1bf;
}

.login-layout .error-text {
  color: #ffb4ab;
}

/* Keyboard accessibility */
.login-layout .form-card button:focus-visible,
.login-layout .form-card a:focus-visible {
  outline: 2px solid #65e59b;
  outline-offset: 3px;
}

/* =========================================
   MOBILE
========================================= */

@media (max-width: 768px) {
  .login-layout {
    background-position: 65% center;

    background-image:
      linear-gradient(
        180deg,
        rgba(14, 43, 27, 0.77) 0%,
        rgba(14, 43, 27, 0.88) 35%,
        rgba(14, 43, 27, 0.96) 100%
      ),
      url('/images/csu-campus.webp');
  }

  .login-layout .form-card {
    padding: 24px;
    border-radius: 16px;
  }
}

@media (max-width: 420px) {
  .login-layout .form-card {
    padding: 20px;
  }
}

/* Respect reduced-motion preferences */
@media (prefers-reduced-motion: reduce) {
  .login-layout *,
  .login-layout *::before,
  .login-layout *::after {
    scroll-behavior: auto;
    transition: none !important;
  }
}


</style>
