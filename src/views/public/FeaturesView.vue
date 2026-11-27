<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16 lg:px-8">
    <header class="max-w-2xl">
      <p class="text-sm font-semibold uppercase tracking-wider text-brand-500">{{ t('features.eyebrow') }}</p>
      <h1 class="mt-2 font-bold text-heading text-title-sm sm:text-title-md">{{ t('features.title') }}</h1>
      <p class="mt-3 text-muted">{{ t('features.subtitle') }}</p>
    </header>

    <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <FeatureCard
        v-for="key in FEATURE_KEYS"
        :key="key"
        :icon="FEATURE_ICONS[key]"
        :title="t(`featureList.${key}.title`)"
        :description="t(`featureList.${key}.desc`)"
        :bullets="[t(`featureList.${key}.b1`), t(`featureList.${key}.b2`), t(`featureList.${key}.b3`)]"
      />
    </div>

    <!-- Detalhamento alternado -->
    <section class="mt-16">
      <h2 class="font-bold text-heading text-title-sm">{{ t('features.detailTitle') }}</h2>
      <div class="mt-8 space-y-6">
        <div
          v-for="(key, index) in FEATURE_KEYS"
          :key="key"
          :class="`surface-card grid items-center gap-8 rounded-2xl border p-6 md:p-8 lg:grid-cols-2 ${
            index % 2 === 1 ? 'lg:[&>*:first-child]:order-2' : ''
          }`"
        >
          <div>
            <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <IconBase :name="FEATURE_ICONS[key]" :size="22" />
            </span>
            <h3 class="mt-4 text-lg font-semibold text-heading">{{ t(`featureList.${key}.title`) }}</h3>
            <p class="mt-2 text-sm text-muted">{{ t(`featureList.${key}.desc`) }}</p>
          </div>
          <ul class="space-y-3">
            <li
              v-for="b in ['b1', 'b2', 'b3']"
              :key="b"
              class="flex items-start gap-3 rounded-xl border border-themed px-4 py-3 text-sm text-body"
            >
              <IconBase name="check-circle" :size="18" class-name="mt-0.5 shrink-0 text-success-500" />
              {{ t(`featureList.${key}.${b}`) }}
            </li>
          </ul>
        </div>
      </div>
    </section>

    <section class="mt-16 overflow-hidden rounded-3xl bg-brand-500 px-6 py-12 text-center sm:px-12">
      <h2 class="mx-auto max-w-2xl font-bold text-white text-title-sm">{{ t('features.ctaTitle') }}</h2>
      <p class="mx-auto mt-3 max-w-xl text-brand-100">{{ t('features.ctaSubtitle') }}</p>
      <RouterLink
        to="/registro"
        class="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-25"
      >
        {{ t('features.ctaButton') }}
        <IconBase name="arrow-right" :size="18" />
      </RouterLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import FeatureCard from '@/components/iv/FeatureCard.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { FEATURE_KEYS } from '@/data/mock'

const FEATURE_ICONS: Record<string, string> = {
  invoices: 'receipt',
  recurring: 'refresh-cw',
  expenses: 'banknote',
  reports: 'bar-chart',
  taxes: 'percent',
  reconciliation: 'check-circle',
}

const { t } = useI18n()
usePageTitle(() => t('nav.features'))
</script>
