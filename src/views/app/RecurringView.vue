<template>
  <PageHeader
    :title="t('recurring.title')"
    :subtitle="t('recurring.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('recurring.title') },
    ]"
  >
    <template #action>
      <button
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="openNew"
      >
        <IconBase name="plus" :size="16" />
        {{ t('recurring.new') }}
      </button>
    </template>
  </PageHeader>

  <div class="grid gap-4 sm:grid-cols-3">
    <KpiCard :title="t('recurring.mrr')" :value="formatCurrency(mrr, locale)" icon="refresh-cw" accent="brand" />
    <KpiCard :title="t('recurring.arr')" :value="formatCurrency(arr, locale)" icon="trending-up" accent="success" />
    <KpiCard :title="t('recurring.activeCount')" :value="activeCount" icon="check-circle" accent="info" />
  </div>

  <div v-if="billing.recurrings.length === 0" class="surface-card mt-6 rounded-2xl border">
    <EmptyState icon="refresh-cw" :title="t('recurring.empty')" :description="t('recurring.emptyDesc')">
      <template #action>
        <button
          type="button"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openNew"
        >
          <IconBase name="plus" :size="16" />
          {{ t('recurring.new') }}
        </button>
      </template>
    </EmptyState>
  </div>

  <div v-else class="mt-6 grid gap-6 lg:grid-cols-2">
    <div v-for="row in billing.recurrings" :key="row.id" class="surface-card rounded-2xl border p-5 md:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-heading">{{ clientName(row.clientId) }}</h2>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <CyclePill :cycle="row.cycle" />
            <ActivePill :active="row.active" />
          </div>
        </div>
        <span :title="t(row.active ? 'recurring.pause' : 'recurring.resume')">
          <SwitchToggle :model-value="row.active" @update:model-value="onToggleActive(row.id)" />
        </span>
      </div>

      <dl class="mt-5 grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt class="text-xs text-muted">{{ t('recurring.value') }}</dt>
          <dd class="mt-1 font-semibold text-heading">{{ formatCurrency(perCycle(row), locale) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-muted">{{ t('recurring.nextIssue') }}</dt>
          <dd class="mt-1 font-semibold text-heading">{{ formatDate(row.nextIssueAt, locale) }}</dd>
        </div>
      </dl>

      <ul class="mt-4 space-y-1.5 border-t border-themed pt-4 text-sm text-muted">
        <li v-for="(item, index) in row.items" :key="index" class="flex justify-between gap-3">
          <span class="truncate">{{ item.quantity }}× {{ item.description }}</span>
          <span class="shrink-0">{{ item.taxRate }}%</span>
        </li>
      </ul>

      <div class="mt-4 border-t border-themed pt-4">
        <p class="text-xs font-medium text-muted">{{ t('recurring.generatedInvoices') }}</p>
        <p v-if="generatedFor(row).length === 0" class="mt-2 text-xs text-muted">
          {{ t('recurring.noGenerated') }}
        </p>
        <div v-else class="mt-2 flex flex-wrap gap-2">
          <RouterLink
            v-for="inv in generatedFor(row)"
            :key="inv.id"
            :to="`/app/faturas/${inv.id}`"
            class="rounded-full border border-themed px-2.5 py-1 text-xs font-medium text-muted transition hover:text-brand-600"
          >
            {{ inv.number }}
          </RouterLink>
        </div>
      </div>

      <div class="mt-5 flex flex-wrap gap-2">
        <button type="button" :class="smallBtn" @click="onGenerate(row.id)">
          <IconBase name="receipt" :size="15" />
          {{ t('recurring.generate') }}
        </button>
        <button type="button" :class="smallBtn" @click="openEdit(row)">
          <IconBase name="edit" :size="15" />
          {{ t('common.edit') }}
        </button>
        <button type="button" :class="`${smallBtn} hover:text-error-500`" @click="onDelete(row.id)">
          <IconBase name="trash" :size="15" />
          {{ t('common.remove') }}
        </button>
      </div>
    </div>
  </div>

  <ModalBase
    :open="draft !== null"
    size="xl"
    :title="draft?.id ? t('common.edit') : t('recurring.new')"
    @close="draft = null"
  >
    <div v-if="draft" class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.client') }}</label>
          <select v-model.number="draft.clientId" :class="control">
            <option v-for="c in billing.clients" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('recurring.cycle') }}</label>
          <select v-model="draft.cycle" :class="control">
            <option v-for="c in CYCLES" :key="c" :value="c">{{ t(`cycles.${c}`) }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('recurring.nextIssue') }}</label>
          <input v-model="draft.nextIssueAt" type="date" :class="control" />
        </div>
      </div>

      <InvoiceItemsEditor
        :items="draft.items"
        :discount="0"
        discount-kind="valor"
        :default-tax-rate="billing.company.defaultTaxRate"
        @items-change="draft.items = $event"
      />

      <label class="flex items-center gap-3 text-sm text-body">
        <SwitchToggle v-model="draft.active" />
        {{ t('recurring.active') }}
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
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import IconBase from '@/components/ui/IconBase.vue'
import KpiCard from '@/components/iv/KpiCard.vue'
import ActivePill from '@/components/iv/ActivePill.vue'
import CyclePill from '@/components/iv/CyclePill.vue'
import InvoiceItemsEditor from '@/components/iv/InvoiceItemsEditor.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { useUiStore } from '@/stores/ui'
import { formatCurrency, formatDate } from '@/lib/format'
import { invoiceTotal, monthlyRecurringRevenue, recurringAnnualValue, round2 } from '@/data/query'
import type { Cycle, LineItem, Recurring } from '@/data/types'

const CYCLES: Cycle[] = ['mensal', 'trimestral', 'semestral', 'anual']

interface DraftState {
  id: number | null
  clientId: number
  cycle: Cycle
  nextIssueAt: string
  active: boolean
  items: LineItem[]
}

const { t, locale } = useI18n()
usePageTitle(() => t('recurring.title'))

const billing = useBillingStore()
const ui = useUiStore()

const draft = ref<DraftState | null>(null)

const clientName = (id: number) => billing.clients.find((c) => c.id === id)?.name ?? '—'

const mrr = computed(() =>
  round2(
    billing.recurrings
      .filter((r) => r.active)
      .reduce((sum, r) => sum + monthlyRecurringRevenue(r.items, r.cycle), 0)
  )
)
const arr = computed(() =>
  round2(
    billing.recurrings
      .filter((r) => r.active)
      .reduce((sum, r) => sum + recurringAnnualValue(r.items, r.cycle), 0)
  )
)
const activeCount = computed(() => billing.recurrings.filter((r) => r.active).length)

const perCycle = (row: Recurring) => invoiceTotal({ items: row.items, discount: 0, discountKind: 'valor' })
const generatedFor = (row: Recurring) =>
  billing.invoices.filter((inv) => row.generatedInvoiceIds.includes(inv.id))

function openNew() {
  const next = new Date()
  next.setMonth(next.getMonth() + 1)
  draft.value = {
    id: null,
    clientId: billing.clients[0]?.id ?? 0,
    cycle: 'mensal',
    nextIssueAt: next.toISOString().slice(0, 10),
    active: true,
    items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: billing.company.defaultTaxRate }],
  }
}

function openEdit(row: Recurring) {
  draft.value = {
    id: row.id,
    clientId: row.clientId,
    cycle: row.cycle,
    nextIssueAt: row.nextIssueAt.slice(0, 10),
    active: row.active,
    items: row.items.map((it) => ({ ...it })),
  }
}

function save() {
  if (!draft.value) return
  const payload = {
    clientId: draft.value.clientId,
    cycle: draft.value.cycle,
    nextIssueAt: new Date(`${draft.value.nextIssueAt}T12:00:00`).toISOString(),
    active: draft.value.active,
    items: draft.value.items,
  }
  if (draft.value.id) billing.updateRecurring(draft.value.id, payload)
  else billing.addRecurring(payload)
  ui.notifySuccess(t('settings.saved'))
  draft.value = null
}

function onToggleActive(id: number) {
  billing.toggleRecurringActive(id)
  ui.notifySuccess(t('settings.saved'))
}

function onGenerate(id: number) {
  const invoice = billing.generateInvoiceFromRecurring(id)
  if (invoice) ui.notifySuccess(t('recurring.generated', { number: invoice.number }))
}

function onDelete(id: number) {
  if (window.confirm(t('recurring.confirmDelete'))) {
    billing.removeRecurring(id)
    ui.notifySuccess(t('recurring.deleted'))
  }
}

const control = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'
const smallBtn =
  'inline-flex h-9 items-center gap-2 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800'
</script>
