
<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useBankStore } from '@/stores/bank'

const route = useRoute()
const router = useRouter()
const bank = useBankStore()

// Determine which account type is being registered.
const role = computed<'member' | 'organization'>(() =>
  route.query.type === 'organization' ? 'organization' : 'member',
)

// Registration form fields.
const fullName = ref('')
const organizationName = ref('')
const username = ref('')
const email = ref('')
const password = ref('')
const confirm = ref('')
const error = ref('')

// Submit registration form.
function submit() {
  error.value = ''

  if (password.value.length < 8) {
    error.value = 'Password must be at least 8 characters.'
    return
  }

  if (password.value !== confirm.value) {
    error.value = 'Passwords do not match.'
    return
  }

  if (role.value === 'organization' && !organizationName.value.trim()) {
    error.value = 'Enter your organization name.'
    return
  }

  const registered = bank.register(
    fullName.value.trim(),
    username.value.trim(),
    email.value.trim(),
    password.value,
    role.value,
    organizationName.value.trim(),
  )

  if (!registered) {
    error.value = 'That username or email is already registered.'
    return
  }

  router.push({
    path: '/login',
    query: {
      type: role.value,
      registered: '1',
    },
  })
}
</script>

<template>
  <main class="register-page">
    <section class="auth-card">
      <RouterLink to="/" class="back-link">
        ← Back to account selection
      </RouterLink>

      <!-- BanCSU branding -->
      <RouterLink to="/" class="brand" aria-label="BanCSU home">
        <img
          src="/images/BanCSULogo.png"
          alt="BanCSU logo"
          class="brand-logo"
        />
        <span class="brand-name">BanCSU</span>
      </RouterLink>

      <span class="pill">
        {{
          role === 'organization'
            ? 'ORGANIZATION REGISTRATION'
            : 'PERSONAL ACCOUNT'
        }}
      </span>

      <h1>
        {{
          role === 'organization'
            ? 'Register your organization'
            : 'Create your account'
        }}
      </h1>

      <p class="muted">
        {{
          role === 'organization'
            ? 'Organization accounts require administrator approval before sign-in.'
            : 'Start your banking journey with BanCSU.'
        }}
      </p>

      <form class="register-form" @submit.prevent="submit">
        <label>
          {{ role === 'organization' ? 'Representative full name' : 'Full name' }}
          <input
            v-model="fullName"
            type="text"
            required
            autocomplete="name"
            placeholder="Your full name"
          />
        </label>

        <label v-if="role === 'organization'">
          Organization name
          <input
            v-model="organizationName"
            type="text"
            required
            autocomplete="organization"
            placeholder="Registered organization name"
          />
        </label>

        <label>
          Username
          <input
            v-model="username"
            type="text"
            required
            minlength="3"
            autocomplete="username"
            placeholder="Choose a username"
          />
        </label>

        <label>
          Email
          <input
            v-model="email"
            type="email"
            required
            autocomplete="email"
            placeholder="you@example.com"
          />
        </label>

        <label>
          Password
          <input
            v-model="password"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
            placeholder="At least 8 characters"
          />
        </label>

        <label>
          Confirm password
          <input
            v-model="confirm"
            type="password"
            required
            autocomplete="new-password"
            placeholder="Re-enter your password"
          />
        </label>

        <p v-if="error" class="error-text" role="alert">
          {{ error }}
        </p>

        <button type="submit" class="btn primary full">
          {{
            role === 'organization'
              ? 'Submit organization registration'
              : 'Create account'
          }}
        </button>
      </form>

      <p class="form-foot">
        Already registered?
        <RouterLink :to="{ path: '/login', query: { type: role } }">
          Log in
        </RouterLink>
      </p>
    </section>
  </main>
</template>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 28px 20px 40px;
  background: var(--bg, #101612);
  color: var(--text, #e8efe9);
}

.auth-card {
  width: 100%;
  max-width: 500px;
}

.back-link {
  display: inline-block;
  margin-bottom: 24px;
  color: var(--primary, #1f9d55);
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  margin-bottom: 24px;
  color: inherit;
  text-decoration: none;
}

.brand-logo {
  display: block;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  object-fit: contain;
}

.brand-name {
  font-size: 23px;
  font-weight: 800;
  letter-spacing: -0.7px;
}

.pill {
  display: inline-block;
  margin-bottom: 16px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgb(31 157 85 / 15%);
  color: var(--primary, #1f9d55);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.2px;
}

h1 {
  margin: 0 0 8px;
  font-size: clamp(26px, 5vw, 32px);
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.8px;
}

.muted {
  margin: 0 0 26px;
  color: var(--text-secondary, #9db0a3);
  font-size: 14px;
  line-height: 1.6;
}

.register-form {
  display: grid;
  gap: 18px;
}

.register-form label {
  display: grid;
  gap: 8px;
  color: var(--text-secondary, #9db0a3);
  font-size: 13px;
  font-weight: 600;
}

.register-form input {
  box-sizing: border-box;
  width: 100%;
  min-height: 48px;
  padding: 12px 14px;
  border: 1px solid var(--border, #2d3b32);
  border-radius: 12px;
  outline: none;
  background: var(--surface, #18211b);
  color: var(--text, #e8efe9);
  font: inherit;
  font-size: 14px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.register-form input::placeholder {
  color: var(--text-secondary, #9db0a3);
  opacity: 0.75;
}

.register-form input:focus {
  border-color: var(--primary, #1f9d55);
  box-shadow: 0 0 0 3px rgb(31 157 85 / 15%);
}

.error-text {
  margin: 0;
  color: var(--error, #e5594f);
  font-size: 13px;
  line-height: 1.5;
}

.btn.full {
  width: 100%;
  min-height: 48px;
  margin-top: 2px;
}

.form-foot {
  margin: 24px 0 0;
  color: var(--text-secondary, #9db0a3);
  font-size: 13px;
  text-align: center;
}

.form-foot a {
  color: var(--primary, #1f9d55);
  font-weight: 700;
  text-decoration: none;
}

.form-foot a:hover {
  text-decoration: underline;
}

@media (max-width: 480px) {
  .register-page {
    padding: 24px 20px 32px;
  }

  .brand-logo {
    width: 44px;
    height: 44px;
  }

  .brand-name {
    font-size: 22px;
  }

  .register-form {
    gap: 16px;
  }
}
</style>
