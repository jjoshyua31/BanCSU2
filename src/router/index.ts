
import { createRouter, createWebHistory } from 'vue-router'

import AccountTypeView from '@/views/AccountTypeView.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import DashboardView from '@/views/DashboardView.vue'
import BankingView from '@/views/BankingView.vue'
import AdminView from '@/views/AdminView.vue'

import { useBankStore } from '@/stores/bank'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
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
router.beforeEach((to) => {
  const bank = useBankStore()

  // Allow public pages
  if (to.meta.public) {
    if (
      bank.currentUser &&
      ['/', '/login', '/admin/login', '/register'].includes(to.path)
    ) {
      return bank.isAdmin ? '/admin/overview' : '/home'
    }

    return true
  }

  // Require login
  if (!bank.currentUser) {
    return to.path.startsWith('/admin')
      ? '/admin/login'
      : '/login?type=member'
  }

  // Only administrators can access admin pages
  if (to.path.startsWith('/admin') && !bank.isAdmin) {
    return '/home'
  }

  // Prevent administrators from accessing member pages
  if (!to.path.startsWith('/admin') && bank.isAdmin) {
    return '/admin/overview'
  }

  return true
})

export default router
