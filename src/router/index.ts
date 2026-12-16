
import { createRouter, createWebHistory } from 'vue-router'

import AccountTypeView from '@/views/AccountTypeView.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import DashboardView from '@/views/DashboardView.vue'
import BankingView from '@/views/BankingView.vue'
import AdminView from '@/views/AdminView.vue'

import { useMemberStore } from '@/stores/member'
import { sessionKey, intentKey } from '@/lib/memberApi'
import { administrator, verifyAdmin } from '@/lib/adminSession'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    { path: '/member-access', component: () => import('@/views/MemberAccess.vue'), meta: { public: true } },
    // Public pages
    {
      path: '/',
      component: AccountTypeView,
      meta: { public: true },
    },
    {
      path: '/login',
      component: LoginView,
      meta: { public: true },
    },
    {
      path: '/admin/login',
      component: LoginView,
      meta: { public: true, adminLogin: true },
    },
    {
      path: '/register',
      component: RegisterView,
      meta: { public: true },
    },

    // Member pages
    {
      path: '/home',
      component: DashboardView,
    },
    {
      path: '/transfer',
      component: BankingView,
      props: { page: 'transfer' },
    },
    {
      path: '/deposit',
      component: BankingView,
      props: { page: 'deposit' },
    },
    {
      path: '/withdraw',
      component: BankingView,
      props: { page: 'withdraw' },
    },
    {
      path: '/history',
      component: BankingView,
      props: { page: 'history' },
    },
    {
      path: '/qr',
      component: BankingView,
      props: { page: 'qr' },
    },
    {
      path: '/scan-qr',
      component: BankingView,
      props: { page: 'scan' },
    },
    {
      path: '/loan',
      component: BankingView,
      props: { page: 'loan' },
    },
    {
      path: '/profile',
      component: BankingView,
      props: { page: 'profile' },
    },

    // Admin pages use the existing AdminView.vue
    {
      path: '/admin',
      redirect: '/admin/overview',
    },
    {
      path: '/admin/:section',
      component: AdminView,
      props: true,
    },

    // Unknown routes
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

// Authentication and role-based navigation
router.beforeEach(async (to) => {

  // Google returns to the already allowed homepage. Preserve the code only until exchange.
  if (to.path === '/' && sessionStorage.getItem(intentKey) &&
      ('code' in to.query || 'error' in to.query || to.hash.includes('error='))) {
    return { path: '/member-access', query: { callback: '1', code: String(to.query.code || '') }, replace: true }
  }

  if (to.meta.public) {
    if (to.path === '/member-access' && administrator.value && !to.query.callback) return '/admin/organizations'
    return true
  }
  if (to.path.startsWith('/admin')) {
    try {
      if (await verifyAdmin()) return true
      return '/admin/login?expired=1'
    } catch {
      administrator.value = null
      return '/admin/login?check=1'
    }
  }
  const member = useMemberStore()
  if (!sessionStorage.getItem(sessionKey)) {
    member.reset()
    return '/login?type=member'
  }
  try {
    const loaded = await member.load(to.path)
    if (loaded === 'admin') return '/admin/overview'
    if (!loaded) return false
    administrator.value = null
    return true
  } catch {
    member.reset()
    return sessionStorage.getItem(sessionKey) ? '/login?type=member&check=1' : '/login?type=member&expired=1'
  }
})

export default router
