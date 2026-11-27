<template>
  <div class="grid gap-6 rounded-2xl border border-themed surface-card p-6 md:p-8 lg:grid-cols-2">
    <div class="space-y-6">
      <div v-for="row in rows" :key="row.key">
        <div class="flex items-center justify-between gap-3">
          <label class="text-sm font-medium text-heading" :for="`sav-${row.key}`">
            {{ t(`savings.${row.key}`) }}
          </label>
          <span class="text-sm font-semibold text-brand-600 dark:text-brand-400">{{ row.display }}</span>
        </div>
        <input
          :id="`sav-${row.key}`"
          type="range"
          :min="row.min"
          :max="row.max"
          :step="row.step"
          :value="row.value"
          class="mt-3 w-full accent-brand-500"
          @input="row.onChange(Number(($event.target as HTMLInputElement).value))"
        />
      </div>
      <p class="flex items-start gap-2 text-xs text-muted">
        <IconBase name="info" :size="14" class-name="mt-0.5 shrink-0" />
        {{ t('savings.disclaimer', { percent: AUTOMATION_FACTOR * 100 }) }}
      </p>
    </div>

    <div class="flex flex-col justify-center rounded-2xl bg-brand-500 p-6 text-white md:p-8">
      <p class="text-sm text-brand-100">{{ t('savings.resultLabel') }}</p>
      <p class="mt-2 text-title-sm font-bold">{{ t('savings.hoursValue', { count: result.savedHours }) }}</p>
      <p class="mt-1 text-sm text-brand-100">{{ t('savings.ofHours', { count: result.manualHours }) }}</p>

      <div class="mt-6 space-y-3 border-t border-white/20 pt-6">
        <div class="flex items-center justify-between gap-3">
          <span class="text-sm text-brand-100">{{ t('savings.perMonth') }}</span>
          <span class="text-lg font-semibold">{{ formatCurrency(result.savedMonthly, locale) }}</span>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span class="text-sm text-brand-100">{{ t('savings.perYear') }}</span>
          <span class="text-lg font-semibold">{{ formatCurrency(result.savedYearly, locale) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency } from '@/lib/format'
import { round2 } from '@/data/query'

/** Redução de tempo assumida ao trocar planilha + editor de texto pelo app. */
const AUTOMATION_FACTOR = 0.8

const { t, locale } = useI18n()

const invoices = ref(40)
const minutes = ref(12)
const hourlyRate = ref(120)

const result = computed(() => {
  const manualHours = round2((invoices.value * minutes.value) / 60)
  const savedHours = round2(manualHours * AUTOMATION_FACTOR)
  const savedMonthly = round2(savedHours * hourlyRate.value)
  return {
    manualHours,
    savedHours,
    savedMonthly,
    savedYearly: round2(savedMonthly * 12),
  }
})

const rows = computed(() => [
  {
    key: 'invoices',
    value: invoices.value,
    min: 5,
    max: 200,
    step: 5,
    onChange: (v: number) => (invoices.value = v),
    display: String(invoices.value),
  },
  {
    key: 'minutes',
    value: minutes.value,
    min: 3,
    max: 40,
    step: 1,
    onChange: (v: number) => (minutes.value = v),
    display: t('savings.minutesValue', { count: minutes.value }),
  },
  {
    key: 'rate',
    value: hourlyRate.value,
    min: 40,
    max: 400,
    step: 10,
    onChange: (v: number) => (hourlyRate.value = v),
    display: formatCurrency(hourlyRate.value, locale.value),
  },
])
</script>
