<template>
  <PageHeader
    :title="t('expenses.title')"
    :subtitle="t('expenses.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('expenses.title') },
    ]"
  >
    <template #action>
      <button
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="draft = EMPTY()"
      >
        <IconBase name="plus" :size="16" />
        {{ t('expenses.new') }}
      </button>
    </template>
  </PageHeader>

  <div class="grid gap-4 sm:grid-cols-3">
    <KpiCard
      :title="t('expenses.totalPeriod')"
      :value="formatCurrency(total, locale)"
      icon="banknote"
      accent="warning"
    />
    <KpiCard
      :title="t('expenses.deductibleTotal')"
      :value="formatCurrency(deductible, locale)"
      icon="shield-check"
      accent="success"
    />
    <KpiCard
      :title="t('expenses.nonDeductibleTotal')"
      :value="formatCurrency(round2(total - deductible), locale)"
      icon="alert-triangle"
      accent="error"
    />
  </div>

  <div class="mt-6 grid gap-6 xl:grid-cols-4">
    <div class="xl:col-span-3">
      <FilterBar :search="search" :search-placeholder="t('common.search')" @update:search="search = $event">
        <FilterSelect
          :value="category"
          :label="t('expenses.filterCategory')"
          @update:value="category = $event as ExpenseCategory | 'todas'"
        >
          <option value="todas">{{ t('expenses.allCategories') }}</option>
          <option v-for="c in CATEGORIES" :key="c" :value="c">{{ t(`expenseCategories.${c}`) }}</option>
        </FilterSelect>
      </FilterBar>

      <div v-if="rows.length === 0" class="surface-card rounded-2xl border">
        <EmptyState icon="banknote" :title="t('expenses.empty')" :description="t('expenses.emptyDesc')" />
      </div>

      <div v-else class="surface-card overflow-hidden rounded-2xl border">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[880px] text-sm">
            <thead>
              <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
                <th class="px-5 py-3 font-medium">{{ t('expenses.date') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('expenses.description') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('expenses.category') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('expenses.receipt') }}</th>
                <th class="px-5 py-3 text-center font-medium">{{ t('expenses.deductible') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('expenses.amount') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[color:var(--tx-border)]">
              <tr v-for="expense in rows" :key="expense.id" class="hover:bg-gray-50 dark:hover:bg-white/5">
                <td class="px-5 py-3 text-muted">{{ formatDate(expense.at, locale) }}</td>
                <td class="px-5 py-3">
                  <p class="font-medium text-heading">{{ expense.description }}</p>
                  <p class="text-xs text-muted">{{ expense.supplier }}</p>
                </td>
                <td class="px-5 py-3">
                  <Badge color="gray" :icon="CATEGORY_ICON[expense.category]">
                    {{ t(`expenseCategories.${expense.category}`) }}
                  </Badge>
                </td>
                <td class="px-5 py-3 text-xs text-muted">
                  <span v-if="expense.receipt" class="inline-flex items-center gap-1.5">
                    <IconBase name="file-text" :size="14" />
                    {{ expense.receipt }}
                  </span>
                  <template v-else>{{ t('expenses.noReceipt') }}</template>
                </td>
                <td class="px-5 py-3">
                  <div class="flex justify-center">
                    <SwitchToggle
                      size="sm"
                      :model-value="expense.deductible"
                      @update:model-value="billing.toggleDeductible(expense.id)"
                    />
                  </div>
                </td>
                <td class="px-5 py-3 text-right font-medium text-heading">
                  {{ formatCurrency(expense.amount, locale) }}
                </td>
                <td class="px-5 py-3">
                  <div class="flex items-center justify-end gap-1.5">
                    <button type="button" :class="iconBtn" :title="t('common.edit')" @click="openEdit(expense)">
                      <IconBase name="edit" :size="15" />
                    </button>
                    <button
                      type="button"
                      :class="`${iconBtn} hover:text-error-500`"
                      :title="t('common.remove')"
                      @click="onDelete(expense.id)"
                    >
                      <IconBase name="trash" :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Por categoria -->
    <div class="surface-card h-fit rounded-2xl border p-5 md:p-6">
      <h2 class="text-base font-semibold text-heading">{{ t('expenses.byCategory') }}</h2>
      <p v-if="byCategory.length === 0" class="mt-4 text-sm text-muted">{{ t('common.empty') }}</p>
      <ul v-else class="mt-5 space-y-4">
        <li v-for="row in byCategory" :key="row.category">
          <div class="flex items-center justify-between gap-2 text-sm">
            <span class="truncate text-body">{{ t(`expenseCategories.${row.category}`) }}</span>
            <span class="shrink-0 font-medium text-heading">{{ formatCurrency(row.amount, locale) }}</span>
          </div>
          <div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div class="h-full rounded-full bg-warning-500" :style="{ width: `${row.share}%` }" />
          </div>
        </li>
      </ul>
    </div>
  </div>

  <ModalBase
    :open="draft !== null"
    size="lg"
    :title="draft?.id ? t('common.edit') : t('expenses.new')"
    @close="draft = null"
  >
    <div v-if="draft" class="grid gap-4 sm:grid-cols-2">
      <div class="sm:col-span-2">
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('expenses.description') }}</label>
        <input v-model="draft.description" :class="control" />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('expenses.date') }}</label>
        <input v-model="draft.at" type="date" :class="control" />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('expenses.amount') }}</label>
        <input
          type="number"
          :min="0"
          :step="10"
          :value="draft.amount"
          :class="control"
          @input="draft.amount = Math.max(0, Number(($event.target as HTMLInputElement).value) || 0)"
        />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('expenses.category') }}</label>
        <select v-model="draft.category" :class="control">
          <option v-for="c in CATEGORIES" :key="c" :value="c">{{ t(`expenseCategories.${c}`) }}</option>
        </select>
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('expenses.supplier') }}</label>
        <input v-model="draft.supplier" :class="control" />
      </div>
      <div class="sm:col-span-2">
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('expenses.attach') }}</label>
        <input
          :value="draft.receipt ?? ''"
          placeholder="nf-1234.pdf"
          :class="control"
          @input="draft.receipt = ($event.target as HTMLInputElement).value"
        />
      </div>
      <label class="flex items-center gap-3 text-sm text-body sm:col-span-2">
        <SwitchToggle v-model="draft.deductible" />
        {{ t('expenses.deductible') }}
      </label>
    </div>

    <template #footer>
      <button
        type="button"
        class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        @click="draft = null"
      >
        {{ t('common.cancel') }}
      </button>
      <button
        type="button"
        class="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="save"
      >
        {{ t('common.save') }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import Badge from '@/components/ui/Badge.vue'
import IconBase from '@/components/ui/IconBase.vue'
import KpiCard from '@/components/iv/KpiCard.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { useUiStore } from '@/stores/ui'
import { formatCurrency, formatDate } from '@/lib/format'
import { expensesByCategory, round2 } from '@/data/query'
import type { Expense, ExpenseCategory } from '@/data/types'

const CATEGORIES: ExpenseCategory[] = [
  'software',
  'escritorio',
  'impostos',
  'servicos',
  'marketing',
  'transporte',
  'equipamento',
  'pessoal',
]

const CATEGORY_ICON: Record<ExpenseCategory, string> = {
  software: 'layers',
  escritorio: 'store',
  impostos: 'percent',
  servicos: 'briefcase',
  marketing: 'zap',
  transporte: 'truck',
  equipamento: 'package',
  pessoal: 'users',
}

type Draft = Omit<Expense, 'id' | 'at'> & { id: number | null; at: string }

const EMPTY = (): Draft => ({
  id: null,
  at: new Date().toISOString().slice(0, 10),
  description: '',
  category: 'servicos',
  amount: 0,
  deductible: true,
  receipt: null,
  supplier: '',
})

const { t, locale } = useI18n()
usePageTitle(() => t('expenses.title'))

const billing = useBillingStore()
const ui = useUiStore()

const search = ref('')
const category = ref<ExpenseCategory | 'todas'>('todas')
const draft = ref<Draft | null>(null)

const rows = computed(() => {
  const term = search.value.trim().toLowerCase()
  return billing.expenses
    .filter((e) => {
      if (category.value !== 'todas' && e.category !== category.value) return false
      if (!term) return true
      return `${e.description} ${e.supplier}`.toLowerCase().includes(term)
    })
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
})

const total = computed(() => round2(rows.value.reduce((sum, e) => sum + e.amount, 0)))
const deductible = computed(() =>
  round2(rows.value.filter((e) => e.deductible).reduce((sum, e) => sum + e.amount, 0))
)
const byCategory = computed(() => expensesByCategory(rows.value))

function openEdit(expense: Expense) {
  draft.value = { ...expense, at: expense.at.slice(0, 10) }
}

function save() {
  if (!draft.value || !draft.value.description.trim()) return
  const payload = {
    at: new Date(`${draft.value.at}T11:00:00`).toISOString(),
    description: draft.value.description,
    category: draft.value.category,
    amount: round2(draft.value.amount),
    deductible: draft.value.deductible,
    receipt: draft.value.receipt?.trim() ? draft.value.receipt.trim() : null,
    supplier: draft.value.supplier,
  }
  if (draft.value.id) {
    billing.updateExpense(draft.value.id, payload)
    ui.notifySuccess(t('expenses.saved'))
  } else {
    billing.addExpense(payload)
    ui.notifySuccess(t('expenses.created'))
  }
  draft.value = null
}

function onDelete(id: number) {
  if (window.confirm(t('expenses.confirmDelete'))) {
    billing.removeExpense(id)
    ui.notifySuccess(t('expenses.deleted'))
  }
}

const control = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'
const iconBtn =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600'
</script>
