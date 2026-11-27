<template>
  <div
    :class="`surface-card relative flex h-full flex-col rounded-2xl border p-6 ${
      plan.featured ? 'border-brand-500 shadow-theme-lg' : ''
    }`"
  >
    <span
      v-if="plan.featured"
      class="absolute -top-3 left-6 rounded-full bg-brand-500 px-3 py-1 text-xs font-medium text-white"
    >
      {{ t('pricing.mostPopular') }}
    </span>

    <h3 class="text-lg font-semibold text-heading">{{ t(`plans.${plan.key}.name`) }}</h3>
    <p class="mt-1 text-sm text-muted">{{ t(`plans.${plan.key}.pitch`) }}</p>

    <p class="mt-6 flex items-end gap-1">
      <span class="text-title-sm font-bold text-heading">{{ formatCurrency(price, locale) }}</span>
      <span class="pb-1.5 text-sm text-muted">{{ t('pricing.perMonth') }}</span>
    </p>
    <p v-if="yearly" class="mt-1 text-xs text-success-600">{{ t('pricing.yearlyNote') }}</p>

    <p class="mt-4 text-sm font-medium text-body">
      {{ t('pricing.invoicesIncluded', { count: plan.invoices }) }}
    </p>

    <ul class="mt-5 flex-1 space-y-2">
      <li v-for="key in plan.featureKeys" :key="key" class="flex items-start gap-2 text-sm text-muted">
        <IconBase name="check-circle" :size="16" class-name="mt-0.5 shrink-0 text-success-500" />
        {{ t(`planFeatures.${key}`) }}
      </li>
    </ul>

    <RouterLink
      to="/registro"
      :class="`mt-6 flex h-11 items-center justify-center rounded-xl text-sm font-medium transition ${
        plan.featured
          ? 'bg-brand-500 text-white hover:bg-brand-600'
          : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
      }`"
    >
      {{ t('pricing.choose') }}
    </RouterLink>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency } from '@/lib/format'
import type { PlanSeed } from '@/data/mock'

withDefaults(
  defineProps<{
    plan: PlanSeed
    /** Preço já ajustado pelo ciclo escolhido (mensal ou anual). */
    price: number
    yearly?: boolean
  }>(),
  { yearly: false }
)

const { t, locale } = useI18n()
</script>
