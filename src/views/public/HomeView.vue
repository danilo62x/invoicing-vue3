<template>
  <!-- Hero -->
  <section class="relative overflow-hidden">
    <div class="pointer-events-none absolute inset-x-0 -top-40 h-96 bg-brand-500/10 blur-3xl" />
    <div class="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24 lg:px-8">
      <div>
        <span class="inline-flex items-center gap-2 rounded-full border border-themed px-3 py-1 text-xs font-medium text-muted">
          <span class="h-1.5 w-1.5 rounded-full bg-success-500" />
          {{ t('home.hero.badge') }}
        </span>
        <h1 class="mt-5 font-bold text-heading text-title-sm sm:text-title-md lg:text-title-lg">
          {{ t('home.hero.title') }}
        </h1>
        <p class="mt-5 max-w-xl text-base text-muted sm:text-lg">{{ t('home.hero.subtitle') }}</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <RouterLink
            to="/registro"
            class="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {{ t('home.hero.cta') }}
            <IconBase name="arrow-right" :size="18" />
          </RouterLink>
          <RouterLink
            to="/precos"
            class="inline-flex h-12 items-center gap-2 rounded-xl border border-themed px-6 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('home.hero.secondary') }}
          </RouterLink>
        </div>
        <p class="mt-4 text-xs text-muted">{{ t('home.hero.note') }}</p>
      </div>

      <!-- Prévia da fatura -->
      <div class="surface-card rounded-2xl border p-6 shadow-theme-lg">
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-3">
            <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
              CC
            </span>
            <div>
              <p class="text-sm font-semibold text-heading">CC-0022</p>
              <p class="text-xs text-muted">TechNova Sistemas</p>
            </div>
          </div>
          <span
            class="rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium text-success-700 dark:bg-success-500/15 dark:text-success-500"
          >
            {{ t('invoiceStatuses.paga') }}
          </span>
        </div>

        <ul class="mt-6 space-y-3 text-sm">
          <li v-for="row in previewRows" :key="row.label" class="flex items-center justify-between gap-3">
            <span class="truncate text-muted">{{ row.label }}</span>
            <span class="shrink-0 font-medium text-heading">{{ formatCurrency(row.value, locale) }}</span>
          </li>
        </ul>

        <div class="mt-5 space-y-2 border-t border-themed pt-4 text-sm">
          <div class="flex justify-between text-muted">
            <span>{{ t('items.taxes') }}</span>
            <span>{{ formatCurrency(42, locale) }}</span>
          </div>
          <div class="flex justify-between text-base font-bold text-heading">
            <span>{{ t('items.total') }}</span>
            <span>{{ formatCurrency(1269, locale) }}</span>
          </div>
        </div>

        <div
          class="mt-5 flex items-center gap-2 rounded-xl bg-success-50 px-4 py-3 text-xs text-success-700 dark:bg-success-500/10 dark:text-success-500"
        >
          <IconBase name="check-circle" :size="16" />
          {{ t('document.settled') }} — PIX
        </div>
      </div>
    </div>
  </section>

  <!-- Números -->
  <section class="border-y border-themed surface-card">
    <div class="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
      <div v-for="s in STATS" :key="s.labelKey">
        <p class="font-bold text-brand-500 text-title-sm">{{ s.value }}</p>
        <p class="mt-1 text-sm text-muted">{{ t(s.labelKey) }}</p>
      </div>
    </div>
  </section>

  <!-- Recursos em destaque -->
  <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20 lg:px-8">
    <div class="max-w-2xl">
      <p class="text-sm font-semibold uppercase tracking-wider text-brand-500">
        {{ t('home.features.eyebrow') }}
      </p>
      <h2 class="mt-2 font-bold text-heading text-title-sm">{{ t('home.features.title') }}</h2>
      <p class="mt-3 text-muted">{{ t('home.features.subtitle') }}</p>
    </div>
    <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <FeatureCard
        v-for="key in highlights"
        :key="key"
        :icon="FEATURE_ICONS[key]"
        :title="t(`featureList.${key}.title`)"
        :description="t(`featureList.${key}.desc`)"
      />
    </div>
    <div class="mt-8">
      <RouterLink
        to="/recursos"
        class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 dark:text-brand-400"
      >
        {{ t('home.plans.all') }}
        <IconBase name="arrow-right" :size="16" />
      </RouterLink>
    </div>
  </section>

  <!-- Economia de tempo -->
  <section class="border-y border-themed bg-gray-50 dark:bg-gray-900/40">
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20 lg:px-8">
      <div class="max-w-2xl">
        <p class="text-sm font-semibold uppercase tracking-wider text-brand-500">
          {{ t('home.savings.eyebrow') }}
        </p>
        <h2 class="mt-2 font-bold text-heading text-title-sm">{{ t('home.savings.title') }}</h2>
        <p class="mt-3 text-muted">{{ t('home.savings.subtitle') }}</p>
      </div>
      <div class="mt-10">
        <SavingsCalculator />
      </div>
    </div>
  </section>

  <!-- Planos -->
  <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20 lg:px-8">
    <div class="max-w-2xl">
      <p class="text-sm font-semibold uppercase tracking-wider text-brand-500">{{ t('home.plans.eyebrow') }}</p>
      <h2 class="mt-2 font-bold text-heading text-title-sm">{{ t('home.plans.title') }}</h2>
      <p class="mt-3 text-muted">{{ t('home.plans.subtitle') }}</p>
    </div>
    <div class="mt-10 grid gap-6 lg:grid-cols-3">
      <PlanCard v-for="plan in PLANS" :key="plan.key" :plan="plan" :price="plan.price" />
    </div>
  </section>

  <!-- Clientes -->
  <section class="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
    <p class="text-center text-sm text-muted">{{ t('home.trust.title') }}</p>
    <div class="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
      <span v-for="logo in LOGOS" :key="logo" class="text-base font-semibold text-gray-400 dark:text-gray-600">
        {{ logo }}
      </span>
    </div>
  </section>

  <!-- CTA -->
  <section class="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
    <div class="overflow-hidden rounded-3xl bg-brand-500 px-6 py-14 text-center sm:px-12">
      <h2 class="mx-auto max-w-2xl font-bold text-white text-title-sm">{{ t('home.cta.title') }}</h2>
      <p class="mx-auto mt-3 max-w-xl text-brand-100">{{ t('home.cta.subtitle') }}</p>
      <RouterLink
        to="/registro"
        class="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-25"
      >
        {{ t('home.cta.button') }}
        <IconBase name="arrow-right" :size="18" />
      </RouterLink>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import FeatureCard from '@/components/iv/FeatureCard.vue'
import PlanCard from '@/components/iv/PlanCard.vue'
import SavingsCalculator from '@/components/iv/SavingsCalculator.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { FEATURE_KEYS, PLANS } from '@/data/mock'
import { formatCurrency } from '@/lib/format'

const FEATURE_ICONS: Record<string, string> = {
  invoices: 'receipt',
  recurring: 'refresh-cw',
  expenses: 'banknote',
  reports: 'bar-chart',
  taxes: 'percent',
  reconciliation: 'check-circle',
}

const STATS = [
  { value: '84 mil', labelKey: 'home.stats.invoices' },
  { value: '3.200', labelKey: 'home.stats.companies' },
  { value: '11', labelKey: 'home.stats.hours' },
  { value: '4,8', labelKey: 'home.stats.rating' },
]

const LOGOS = ['Vida Plena', 'TechNova', 'Serra Azul', 'Bom Preço', 'Studio Alfa', 'Andrade']

const { t, locale } = useI18n()
usePageTitle('')

const highlights = FEATURE_KEYS.slice(0, 3)

const previewRows = computed(() => [
  { label: t('home.preview.item1'), value: 882 },
  { label: t('home.preview.item2'), value: 387 },
])
</script>
