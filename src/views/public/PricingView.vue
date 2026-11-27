<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16 lg:px-8">
    <header class="mx-auto max-w-2xl text-center">
      <p class="text-sm font-semibold uppercase tracking-wider text-brand-500">{{ t('pricing.eyebrow') }}</p>
      <h1 class="mt-2 font-bold text-heading text-title-sm sm:text-title-md">{{ t('pricing.title') }}</h1>
      <p class="mt-3 text-muted">{{ t('pricing.subtitle') }}</p>

      <div class="mt-8 inline-flex rounded-xl border border-themed p-1">
        <button
          v-for="option in [false, true]"
          :key="String(option)"
          type="button"
          :class="`rounded-lg px-4 py-2 text-sm font-medium transition ${
            yearly === option ? 'bg-brand-500 text-white' : 'text-muted hover:text-heading'
          }`"
          @click="yearly = option"
        >
          {{ t(option ? 'pricing.yearly' : 'pricing.monthly') }}
        </button>
      </div>
    </header>

    <div class="mt-12 grid gap-6 lg:grid-cols-3">
      <PlanCard
        v-for="plan in PLANS"
        :key="plan.key"
        :plan="plan"
        :yearly="yearly"
        :price="yearly ? round2(plan.price * YEARLY_FACTOR) : plan.price"
      />
    </div>

    <p class="mt-6 flex items-center justify-center gap-2 text-xs text-muted">
      <IconBase name="shield-check" :size="15" />
      {{ t('pricing.guarantee') }}
    </p>

    <!-- Comparativo -->
    <section class="mt-16">
      <div class="surface-card overflow-x-auto rounded-2xl border">
        <table class="w-full min-w-[640px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left">
              <th class="px-5 py-4 font-medium text-muted">{{ t('home.plans.all') }}</th>
              <th v-for="plan in PLANS" :key="plan.key" class="px-5 py-4 text-center font-semibold text-heading">
                {{ t(`plans.${plan.key}.name`) }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[color:var(--tx-border)]">
            <tr v-for="feature in COMPARISON_KEYS" :key="feature">
              <td class="px-5 py-3 text-body">{{ t(`planFeatures.${feature}`) }}</td>
              <td v-for="plan in PLANS" :key="plan.key" class="px-5 py-3 text-center">
                <IconBase
                  v-if="plan.featureKeys.includes(feature)"
                  name="check"
                  :size="18"
                  class-name="mx-auto text-success-500"
                />
                <span v-else class="text-gray-300 dark:text-gray-700">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- FAQ -->
    <section class="mt-16">
      <h2 class="font-bold text-heading text-title-sm">{{ t('pricing.faqTitle') }}</h2>
      <div class="mt-6">
        <FaqAccordion :keys="FAQ_KEYS" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import PlanCard from '@/components/iv/PlanCard.vue'
import FaqAccordion from '@/components/iv/FaqAccordion.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { FAQ_KEYS, PLANS } from '@/data/mock'
import { round2 } from '@/data/query'

/** Plano anual dá dois meses grátis: 10/12 do preço mensal. */
const YEARLY_FACTOR = 10 / 12

const COMPARISON_KEYS = [
  'invoices',
  'clients',
  'quotes',
  'recurring',
  'expenses',
  'reports',
  'export',
  'multiUser',
  'api',
  'support',
] as const

const { t } = useI18n()
usePageTitle(() => t('nav.pricing'))

const yearly = ref(false)
</script>
