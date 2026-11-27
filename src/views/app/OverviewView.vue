<template>
  <PageHeader :title="t('dashboard.title')" :subtitle="t('dashboard.subtitle')">
    <template #action>
      <RouterLink
        to="/app/faturas"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        <IconBase name="plus" :size="16" />
        {{ t('invoices.new') }}
      </RouterLink>
    </template>
  </PageHeader>

  <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard
      :title="t('dashboard.kpi.receivable')"
      :value="formatCurrency(totalReceivable, locale)"
      icon="receipt"
      accent="brand"
      :hint="t('dashboard.kpi.receivableHint', { count: open.length })"
    />
    <KpiCard
      :title="t('dashboard.kpi.overdue')"
      :value="formatCurrency(totalOverdue, locale)"
      icon="alert-triangle"
      accent="error"
      :hint="t('dashboard.kpi.overdueHint', { count: overdueRows.length })"
    />
    <KpiCard
      :title="t('dashboard.kpi.received')"
      :value="formatCurrency(received, locale)"
      icon="banknote"
      accent="success"
      :hint="t('dashboard.kpi.receivedHint')"
    />
    <KpiCard
      :title="t('dashboard.kpi.expenses')"
      :value="formatCurrency(spent, locale)"
      icon="credit-card"
      accent="warning"
      :hint="t('dashboard.kpi.expensesHint', { count: monthExpenses.length })"
    />
  </div>

  <div class="mt-6 grid gap-6 xl:grid-cols-3">
    <!-- Entradas × saídas -->
    <div class="rounded-2xl border border-themed surface-card p-5 shadow-theme-sm xl:col-span-2 md:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-base font-semibold text-heading">{{ t('dashboard.chart.title') }}</h2>
        <span class="text-xs text-muted">{{ t('dashboard.chart.months', { count: 6 }) }}</span>
      </div>
      <div class="mt-4">
        <ApexChart type="bar" :height="320" :series="chartSeries" :options="chartOptions" />
      </div>
    </div>

    <!-- Saldo projetado -->
    <div class="flex flex-col gap-6">
      <div class="rounded-2xl border border-themed bg-brand-500 p-6 text-white shadow-theme-sm">
        <p class="text-sm text-brand-100">{{ t('dashboard.projected.title') }}</p>
        <p class="mt-2 text-title-sm font-bold">{{ formatCurrency(projected, locale) }}</p>
        <p class="mt-2 text-xs text-brand-100">{{ t('dashboard.projected.hint') }}</p>
      </div>

      <div class="flex-1 rounded-2xl border border-themed surface-card p-5 shadow-theme-sm md:p-6">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.topClients.title') }}</h2>
          <RouterLink to="/app/clientes" class="text-xs font-medium text-brand-600 dark:text-brand-400">
            {{ t('common.viewAll') }}
          </RouterLink>
        </div>
        <p v-if="topClients.length === 0" class="mt-6 text-sm text-muted">{{ t('dashboard.topClients.empty') }}</p>
        <ul v-else class="mt-5 space-y-4">
          <li v-for="row in topClients" :key="row.clientId">
            <div class="flex items-center justify-between gap-2 text-sm">
              <span class="truncate text-body">{{ row.name }}</span>
              <span class="shrink-0 font-medium text-heading">{{ formatCurrency(row.amount, locale) }}</span>
            </div>
            <div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div class="h-full rounded-full bg-brand-500" :style="{ width: `${row.share}%` }" />
            </div>
            <p class="mt-1 text-xs text-muted">
              {{ t('dashboard.topClients.invoices', { count: row.invoices }) }}
            </p>
          </li>
        </ul>
      </div>
    </div>
  </div>

  <div class="mt-6 grid gap-6 lg:grid-cols-2">
    <!-- Faturas vencendo -->
    <div class="rounded-2xl border border-themed surface-card p-5 shadow-theme-sm md:p-6">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-heading">{{ t('dashboard.upcoming.title') }}</h2>
        <RouterLink to="/app/faturas" class="text-xs font-medium text-brand-600 dark:text-brand-400">
          {{ t('common.viewAll') }}
        </RouterLink>
      </div>
      <p v-if="upcoming.length === 0" class="mt-6 text-sm text-muted">{{ t('dashboard.upcoming.empty') }}</p>
      <ul v-else class="mt-4 divide-y divide-[color:var(--tx-border)]">
        <li v-for="inv in upcoming" :key="inv.id" class="flex items-center justify-between gap-3 py-3">
          <div class="min-w-0">
            <RouterLink
              :to="`/app/faturas/${inv.id}`"
              class="truncate text-sm font-medium text-heading hover:text-brand-600"
            >
              {{ inv.number }} · {{ clientName(inv.clientId) }}
            </RouterLink>
            <p class="truncate text-xs text-muted">
              {{ formatDate(inv.dueAt, locale) }} ·
              {{ t('dashboard.upcoming.dueIn', { count: Math.max(0, daysUntilDue(inv, now)) }) }}
            </p>
          </div>
          <span class="shrink-0 text-sm font-semibold text-heading">
            {{ formatCurrency(invoiceBalance(inv), locale) }}
          </span>
        </li>
      </ul>
    </div>

    <!-- Em atraso -->
    <div class="rounded-2xl border border-themed surface-card p-5 shadow-theme-sm md:p-6">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-heading">{{ t('dashboard.overdueList.title') }}</h2>
        <RouterLink to="/app/faturas" class="text-xs font-medium text-brand-600 dark:text-brand-400">
          {{ t('common.viewAll') }}
        </RouterLink>
      </div>
      <p v-if="late.length === 0" class="mt-6 text-sm text-muted">{{ t('dashboard.overdueList.empty') }}</p>
      <ul v-else class="mt-4 divide-y divide-[color:var(--tx-border)]">
        <li v-for="inv in late" :key="inv.id" class="flex items-center justify-between gap-3 py-3">
          <div class="min-w-0">
            <RouterLink
              :to="`/app/faturas/${inv.id}`"
              class="truncate text-sm font-medium text-heading hover:text-brand-600"
            >
              {{ inv.number }} · {{ clientName(inv.clientId) }}
            </RouterLink>
            <p class="truncate text-xs text-error-500">
              {{ t('dashboard.overdueList.daysLate', { count: daysOverdue(inv, now) }) }}
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-3">
            <InvoicePill :status="effectiveStatus(inv, now)" />
            <span class="text-sm font-semibold text-heading">
              {{ formatCurrency(invoiceBalance(inv), locale) }}
            </span>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import PageHeader from '@/components/app/PageHeader.vue'
import KpiCard from '@/components/iv/KpiCard.vue'
import InvoicePill from '@/components/iv/InvoicePill.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import IconBase from '@/components/ui/IconBase.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { formatCompact, formatCurrency, formatDate } from '@/lib/format'
import {
  daysOverdue,
  daysUntilDue,
  effectiveStatus,
  expensesInMonth,
  invoiceBalance,
  isOverdue,
  monthKey,
  overdueTotal,
  projectedBalance,
  receivable,
  receivedInMonth,
  revenueByClient,
  revenueByMonth,
  upcomingDue,
} from '@/data/query'

const { t, locale } = useI18n()
usePageTitle(() => t('dashboard.title'))

const billing = useBillingStore()

const now = new Date()
const currentMonth = monthKey(now)

const open = computed(() => billing.invoices.filter((inv) => inv.status === 'enviada'))
const overdueRows = computed(() => billing.invoices.filter((inv) => isOverdue(inv, now)))
const monthExpenses = computed(() => billing.expenses.filter((e) => monthKey(e.at) === currentMonth))

const totalReceivable = computed(() => receivable(billing.invoices))
const totalOverdue = computed(() => overdueTotal(billing.invoices, now))
const received = computed(() => receivedInMonth(billing.invoices, now.getFullYear(), now.getMonth()))
const spent = computed(() => expensesInMonth(billing.expenses, now.getFullYear(), now.getMonth()))
const projected = computed(() => projectedBalance(billing.invoices, billing.expenses, now))

const series = computed(() => revenueByMonth(billing.invoices, billing.expenses, 6, locale.value, now))
const topClients = computed(() => revenueByClient(billing.invoices, billing.clients).slice(0, 5))
const upcoming = computed(() => upcomingDue(billing.invoices, 15, now).slice(0, 5))
const late = computed(() =>
  [...overdueRows.value].sort((a, b) => daysOverdue(b, now) - daysOverdue(a, now)).slice(0, 5)
)

const chartSeries = computed(() => [
  { name: t('dashboard.chart.revenue'), data: series.value.map((p) => p.revenue) },
  { name: t('dashboard.chart.expenses'), data: series.value.map((p) => p.expenses) },
])

const chartOptions = computed<ApexOptions>(() => ({
  colors: ['#12b76a', '#f04438'],
  xaxis: { categories: series.value.map((p) => p.label) },
  yaxis: { labels: { formatter: (v: number) => formatCompact(v, locale.value) } },
  plotOptions: { bar: { borderRadius: 5, columnWidth: '55%' } },
  legend: { position: 'top', horizontalAlign: 'right' },
  tooltip: { y: { formatter: (v: number) => formatCurrency(v, locale.value) } },
}))

const clientName = (id: number) => billing.clients.find((c) => c.id === id)?.name ?? '—'
</script>
