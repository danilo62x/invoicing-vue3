<template>
  <PageHeader
    :title="t('reports.title')"
    :subtitle="t('reports.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('reports.title') },
    ]"
  >
    <template #action>
      <div class="inline-flex rounded-xl border border-themed p-1">
        <button
          v-for="option in RANGES"
          :key="option"
          type="button"
          :class="`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            months === option ? 'bg-brand-500 text-white' : 'text-muted hover:text-heading'
          }`"
          @click="months = option"
        >
          {{ t(RANGE_LABEL[option]) }}
        </button>
      </div>
    </template>
  </PageHeader>

  <!-- Receita por período -->
  <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
    <h2 class="text-base font-semibold text-heading">{{ t('reports.revenueByPeriod') }}</h2>
    <div class="mt-4">
      <ApexChart type="area" :height="300" :series="periodSeries" :options="periodOptions" />
    </div>
  </div>

  <div class="mt-6 grid gap-6 xl:grid-cols-2">
    <!-- Receita por cliente -->
    <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
      <h2 class="text-base font-semibold text-heading">{{ t('reports.revenueByClient') }}</h2>
      <p v-if="byClient.length === 0" class="mt-4 text-sm text-muted">{{ t('reports.empty') }}</p>
      <div v-else class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[420px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
              <th class="py-2 pr-4 font-medium">{{ t('common.client') }}</th>
              <th class="w-24 py-2 pr-4 text-right font-medium">{{ t('reports.share') }}</th>
              <th class="w-36 py-2 text-right font-medium">{{ t('common.total') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[color:var(--tx-border)]">
            <tr v-for="row in byClient" :key="row.clientId">
              <td class="py-2.5 pr-4 text-body">{{ row.name }}</td>
              <td class="py-2.5 pr-4 text-right text-muted">{{ row.share }}%</td>
              <td class="py-2.5 text-right font-medium text-heading">{{ money(row.amount) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Despesas por categoria -->
    <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
      <h2 class="text-base font-semibold text-heading">{{ t('reports.expensesByCategory') }}</h2>
      <p v-if="byCategory.length === 0" class="mt-4 text-sm text-muted">{{ t('reports.empty') }}</p>
      <div v-else class="mt-2">
        <ApexChart type="donut" :height="300" :series="donutSeries" :options="donutOptions" />
      </div>
    </div>
  </div>

  <div class="mt-6 grid gap-6 xl:grid-cols-2">
    <!-- Receita por serviço -->
    <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
      <h2 class="text-base font-semibold text-heading">{{ t('reports.revenueByService') }}</h2>
      <p v-if="byService.length === 0" class="mt-4 text-sm text-muted">{{ t('reports.empty') }}</p>
      <ul v-else class="mt-5 space-y-4">
        <li v-for="row in byService.slice(0, 8)" :key="row.description">
          <div class="flex items-center justify-between gap-2 text-sm">
            <span class="truncate text-body">{{ row.description }}</span>
            <span class="shrink-0 font-medium text-heading">{{ money(row.amount) }}</span>
          </div>
          <div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div class="h-full rounded-full bg-brand-500" :style="{ width: `${row.share}%` }" />
          </div>
          <p class="mt-1 text-xs text-muted">
            {{ t('reports.quantity') }} {{ formatNumber(row.quantity, locale) }} · {{ row.share }}%
          </p>
        </li>
      </ul>
    </div>

    <!-- DRE + impostos -->
    <div class="space-y-6">
      <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
        <h2 class="text-base font-semibold text-heading">{{ t('reports.incomeStatement') }}</h2>
        <dl class="mt-4 space-y-2 text-sm">
          <div
            v-for="row in dreRows"
            :key="row.key"
            :class="`flex justify-between gap-3 ${
              row.strong ? 'border-t border-themed pt-2 font-semibold text-heading' : 'text-muted'
            }`"
          >
            <dt>{{ t(`reports.dre.${row.key}`) }}</dt>
            <dd :class="row.value < 0 && !row.strong ? 'text-error-500' : ''">{{ money(row.value) }}</dd>
          </div>
          <div class="flex justify-between gap-3 border-t border-themed pt-2 text-muted">
            <dt>{{ t('reports.dre.margin') }}</dt>
            <dd :class="dre.margin >= 0 ? 'text-success-600' : 'text-error-500'">{{ dre.margin }}%</dd>
          </div>
        </dl>
      </div>

      <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
        <h2 class="text-base font-semibold text-heading">{{ t('reports.taxes') }}</h2>
        <dl class="mt-4 space-y-2 text-sm">
          <div class="flex justify-between gap-3 text-muted">
            <dt>{{ t('reports.tax.base') }}</dt>
            <dd>{{ money(taxes.base) }}</dd>
          </div>
          <div class="flex justify-between gap-3 text-muted">
            <dt>{{ t('reports.tax.itemTaxes') }}</dt>
            <dd>{{ money(taxes.itemTaxes) }}</dd>
          </div>
          <div class="flex justify-between gap-3 text-muted">
            <dt>{{ t('reports.tax.rate') }}</dt>
            <dd>{{ taxes.simplesRate }}%</dd>
          </div>
          <div class="flex justify-between gap-3 text-muted">
            <dt>{{ t('reports.tax.simples') }}</dt>
            <dd>{{ money(taxes.simples) }}</dd>
          </div>
          <div class="flex justify-between gap-3 border-t border-themed pt-2 text-base font-bold text-heading">
            <dt>{{ t('reports.tax.total') }}</dt>
            <dd>{{ money(taxes.total) }}</dd>
          </div>
        </dl>
        <p class="mt-4 flex items-start gap-2 text-xs text-muted">
          <IconBase name="info" :size="14" class-name="mt-0.5 shrink-0" />
          {{ t('reports.tax.note') }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import PageHeader from '@/components/app/PageHeader.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import IconBase from '@/components/ui/IconBase.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { formatCompact, formatCurrency, formatNumber } from '@/lib/format'
import {
  estimatedTaxes,
  expensesByCategory,
  revenueByClient,
  revenueByMonth,
  revenueByService,
  simplifiedIncomeStatement,
  type DateRange,
} from '@/data/query'

const RANGES = [3, 6, 12] as const
type RangeMonths = (typeof RANGES)[number]

const RANGE_LABEL: Record<RangeMonths, string> = {
  3: 'reports.last3',
  6: 'reports.last6',
  12: 'reports.last12',
}

const { t, locale } = useI18n()
usePageTitle(() => t('reports.title'))

const billing = useBillingStore()

const months = ref<RangeMonths>(6)
const now = new Date()

const range = computed<DateRange>(() => {
  const from = new Date(now.getFullYear(), now.getMonth() - (months.value - 1), 1)
  return { from: from.toISOString(), to: now.toISOString() }
})

const series = computed(() =>
  revenueByMonth(billing.invoices, billing.expenses, months.value, locale.value, now)
)
const byClient = computed(() => revenueByClient(billing.invoices, billing.clients, range.value))
const byService = computed(() => revenueByService(billing.invoices, range.value))
const byCategory = computed(() => expensesByCategory(billing.expenses, range.value))
const dre = computed(() => simplifiedIncomeStatement(billing.invoices, billing.expenses, range.value))
const taxes = computed(() =>
  estimatedTaxes(billing.invoices, range.value, billing.company.defaultTaxRate + 1)
)

const money = (value: number) => formatCurrency(value, locale.value)

const periodSeries = computed(() => [
  { name: t('dashboard.chart.revenue'), data: series.value.map((p) => p.revenue) },
  { name: t('dashboard.chart.expenses'), data: series.value.map((p) => p.expenses) },
])

const periodOptions = computed<ApexOptions>(() => ({
  colors: ['#465fff', '#f79009'],
  xaxis: { categories: series.value.map((p) => p.label) },
  yaxis: { labels: { formatter: (v: number) => formatCompact(v, locale.value) } },
  fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.05 } },
  legend: { position: 'top', horizontalAlign: 'right' },
  tooltip: { y: { formatter: (v: number) => money(v) } },
}))

const donutSeries = computed(() => byCategory.value.map((row) => row.amount))

const donutOptions = computed<ApexOptions>(() => ({
  labels: byCategory.value.map((row) => t(`expenseCategories.${row.category}`)),
  legend: { position: 'bottom' },
  colors: ['#465fff', '#12b76a', '#f79009', '#f04438', '#0ba5ec', '#7592ff', '#32d583', '#fdb022'],
  tooltip: { y: { formatter: (v: number) => money(v) } },
  plotOptions: { pie: { donut: { size: '62%' } } },
}))

const dreRows = computed<{ key: string; value: number; strong?: boolean }[]>(() => [
  { key: 'revenue', value: dre.value.revenue },
  { key: 'taxes', value: -dre.value.taxes },
  { key: 'grossProfit', value: dre.value.grossProfit, strong: true },
  { key: 'deductible', value: -dre.value.deductibleExpenses },
  { key: 'nonDeductible', value: -dre.value.nonDeductibleExpenses },
  { key: 'totalExpenses', value: -dre.value.totalExpenses, strong: true },
  { key: 'netProfit', value: dre.value.netProfit, strong: true },
])
</script>
