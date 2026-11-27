import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Site público (navbar + rodapé)
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/public/HomeView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/recursos',
      name: 'features',
      component: () => import('@/views/public/FeaturesView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/precos',
      name: 'pricing',
      component: () => import('@/views/public/PricingView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/sobre',
      name: 'about',
      component: () => import('@/views/public/AboutView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/contato',
      name: 'contact',
      component: () => import('@/views/public/ContactView.vue'),
      meta: { layout: 'public' },
    },

    // Autenticação (layout em branco)
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/public/LoginView.vue'),
      meta: { layout: 'blank' },
    },
    {
      path: '/registro',
      name: 'register',
      component: () => import('@/views/public/RegisterView.vue'),
      meta: { layout: 'blank' },
    },

    // Área logada (guardada, layout com sidebar)
    {
      path: '/app',
      name: 'overview',
      component: () => import('@/views/app/OverviewView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/faturas',
      name: 'invoices',
      component: () => import('@/views/app/InvoicesView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/faturas/:id',
      name: 'invoice-detail',
      component: () => import('@/views/app/InvoiceDetailView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/orcamentos',
      name: 'quotes',
      component: () => import('@/views/app/QuotesView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/recorrentes',
      name: 'recurring',
      component: () => import('@/views/app/RecurringView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/clientes',
      name: 'clients',
      component: () => import('@/views/app/ClientsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/despesas',
      name: 'expenses',
      component: () => import('@/views/app/ExpensesView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/relatorios',
      name: 'reports',
      component: () => import('@/views/app/ReportsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/configuracoes',
      name: 'settings',
      component: () => import('@/views/app/SettingsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },

    // 404 (layout em branco)
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/app/NotFoundView.vue'),
      meta: { layout: 'blank' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
})

export default router
