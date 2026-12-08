
<script setup lang="ts">
// ==========================================
// IMPORTS
// ==========================================
import { useRouter } from 'vue-router'
import {
  UserRound,
  Building2,
  ShieldCheck,
} from 'lucide-vue-next'

// ==========================================
// ROUTER
// ==========================================
const router = useRouter()

// ==========================================
// ACCOUNT TYPE SELECTION
// ==========================================
type AccountType = 'member' | 'organization' | 'admin'

function choose(type: AccountType) {
  if (type === 'admin') {
    router.push('/admin/login')
    return
  }

  router.push({
    path: '/login',
    query: { type },
  })
}
</script>

<template>
  <main class="role-page">

    <!-- ======================================
         WELCOME SECTION
    ======================================= -->
    <section class="role-intro">

      <!-- BanCSU Logo -->
      <div class="brand large">
        <img
          src="/BanCSULogo.png"
          alt="BanCSU Logo"
          class="brand-logo"
        />

        <span>BanCSU</span>
      </div>

      <!-- Welcome Slogan -->
      <span class="eyebrow">
        YOUR MONEY. YOUR FUTURE.
      </span>

      <!-- Welcome Heading -->
      <h1>
        Welcome to<br />
        smarter banking.
      </h1>

      <!-- Welcome Description -->
      <p>
        Your banking journey starts here. Choose the account
        that suits you and enjoy convenient banking services
        designed for individuals, organizations, and administrators.
      </p>

    </section>


    <!-- ======================================
         ACCOUNT TYPE OPTIONS
    ======================================= -->
    <section
      class="role-options"
      aria-labelledby="choose-title"
    >

      <span class="eyebrow">
        GET STARTED
      </span>

      <h2 id="choose-title">
        How will you use BanCSU?
      </h2>


      <!-- ====================================
           MEMBER ACCOUNT
      ===================================== -->
      <button
        type="button"
        class="role-card"
        @click="choose('member')"
      >
        <span class="role-symbol member-symbol" aria-hidden="true">
          <UserRound :size="25" :stroke-width="1.8" />
        </span>

        <span class="role-copy">
          <strong>Member</strong>

          <small>
            Personal account, transfers, deposits,
            withdrawals, loans and history.
          </small>

          <em>Mobile banking experience</em>
        </span>

        <span class="role-arrow" aria-hidden="true">
          →
        </span>
      </button>


      <!-- ====================================
           ORGANIZATION ACCOUNT
      ===================================== -->
      <button
        type="button"
        class="role-card"
        @click="choose('organization')"
      >
        <span
          class="role-symbol organization-symbol"
          aria-hidden="true"
        >
          <Building2 :size="25" :stroke-width="1.8" />
        </span>

        <span class="role-copy">
          <strong>Organization</strong>

          <small>
            Organization account access and banking
            activities for registered groups.
          </small>

          <em>Mobile banking experience</em>
        </span>

        <span class="role-arrow" aria-hidden="true">
          →
        </span>
      </button>


      <!-- ====================================
           ADMINISTRATOR ACCOUNT
      ===================================== -->
      <button
        type="button"
        class="role-card admin-role"
        @click="choose('admin')"
      >
        <span
          class="role-symbol admin-symbol"
          aria-hidden="true"
        >
          <ShieldCheck :size="25" :stroke-width="1.8" />
        </span>

        <span class="role-copy">
          <strong>Administrator</strong>

          <small>
            Manage members, organizations, loans,
            approvals, reports and settings.
          </small>

          <em>Desktop admin console</em>
        </span>

        <span class="role-arrow" aria-hidden="true">
          →
        </span>
      </button>


      <!-- ====================================
           REGISTRATION LINKS
      ===================================== -->
      <div class="form-foot">

        <p>New to BanCSU?</p>

        <a href="/register">
          Register a personal account
        </a>

        <span>or</span>

        <a href="/register?type=organization">
          Register an organization
        </a>

      </div>

    </section>
  </main>
</template>
