<template>
  <PageHeader
    :title="t('invoices.title')"
    :subtitle="t('invoices.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('invoices.title') },
    ]"
  >
    <template #action>
      <button
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="editor.startInvoice(billing.company)"
      >
        <IconBase name="plus" :size="16" />
        {{ t('invoices.new') }}
      </button>
    </template>
  </PageHeader>

  <!-- Resumo do filtro -->
  <div class="mb-5 grid gap-4 sm:grid-cols-3">
    <div v-for="card in summaryCards" :key="card.key" class="surface-card flex items-center gap-4 rounded-xl border p-4">
      <span
        :class="`flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800 ${card.accent}`"
      >
        <IconBase :name="card.icon" :size="18" />
      </span>
      <div>
        <p class="text-xs text-muted">{{ t(`invoices.${card.key}`) }}</p>
        <p class="text-base font-semibold text-heading">{{ formatCurrency(card.value, locale) }}</p>
      </div>
    </div>
  </div>

  <!-- Chips por status -->
  <div class="mb-4 flex flex-wrap gap-2">
    <button
      type="button"
      :class="`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
        status === 'todas'
          ? 'border-brand-500 bg-brand-500 text-white'
          : 'border-themed text-muted hover:text-heading'
      }`"
      @click="setStatus('todas')"
    >
      {{ t('invoices.allStatuses') }} · {{ billing.invoices.length }}
    </button>
    <button
      v-for="s in STATUSES"
      :key="s"
      type="button"
      :class="`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
        status === s ? 'border-brand-500 bg-brand-500 text-white' : 'border-themed text-muted hover:text-heading'
      }`"
      @click="setStatus(s)"
    >
      {{ t(`invoiceStatuses.${s}`) }} · {{ counts[s] }}
    </button>
  </div>

  <FilterBar
    :search="search"
    :search-placeholder="t('invoices.searchPlaceholder')"
    @update:search="setSearch"
  >
    <FilterSelect :value="clientId" :label="t('invoices.filterClient')" @update:value="setClientId">
      <option value="todos">{{ t('invoices.allClients') }}</option>
      <option v-for="c in billing.clients" :key="c.id" :value="c.id">{{ c.name }}</option>
    </FilterSelect>
    <label class="flex items-center gap-2 text-sm text-muted">
      <span>{{ t('invoices.filterFrom') }}</span>
      <input
        type="date"
        :value="from"
        class="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
        @input="setFrom(($event.target as HTMLInputElement).value)"
      />
    </label>
    <label class="flex items-center gap-2 text-sm text-muted">
      <span>{{ t('invoices.filterTo') }}</span>
      <input
        type="date"
        :value="to"
        class="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
        @input="setTo(($event.target as HTMLInputElement).value)"
      />
    </label>
  </FilterBar>

  <div v-if="rows.length === 0" class="surface-card rounded-2xl border">
    <EmptyState icon="receipt" :title="t('invoices.empty')" :description="t('invoices.emptyDesc')">
      <template #action>
        <button
          type="button"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="editor.startInvoice(billing.company)"
        >
          <IconBase name="plus" :size="16" />
          {{ t('invoices.new') }}
        </button>
      </template>
    </EmptyState>
  </div>

  <template v-else>
    <div class="surface-card overflow-hidden rounded-2xl border">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[920px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
              <th class="px-5 py-3 font-medium">{{ t('invoices.number') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.client') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.issuedAt') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.dueAt') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('common.status') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('invoices.total') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('invoices.balance') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[color:var(--tx-border)]">
            <tr v-for="inv in pageRows" :key="inv.id" class="hover:bg-gray-50 dark:hover:bg-white/5">
              <td class="px-5 py-3">
                <RouterLink :to="`/app/faturas/${inv.id}`" class="font-medium text-heading hover:text-brand-600">
                  {{ inv.number }}
                </RouterLink>
              </td>
              <td class="px-5 py-3 text-body">{{ clientName(inv.clientId) }}</td>
              <td class="px-5 py-3 text-muted">{{ formatDate(inv.issuedAt, locale) }}</td>
              <td :class="`px-5 py-3 ${isOverdue(inv, now) ? 'font-medium text-error-500' : 'text-muted'}`">
                {{ formatDate(inv.dueAt, locale) }}
              </td>
              <td class="px-5 py-3">
                <InvoicePill :status="effectiveStatus(inv, now)" />
              </td>
              <td class="px-5 py-3 text-right font-medium text-heading">
                {{ formatCurrency(invoiceTotal(inv), locale) }}
              </td>
              <td class="px-5 py-3 text-right">
                <span :class="invoiceBalance(inv) > 0 ? 'font-medium text-heading' : 'text-muted'">
                  {{ formatCurrency(invoiceBalance(inv), locale) }}
                </span>
                <p
                  v-if="inv.payments.length > 0 && invoiceBalance(inv) > 0"
                  class="text-xs text-warning-600 dark:text-warning-500"
                >
                  {{ formatCurrency(invoicePaid(inv), locale) }} {{ t('document.paid').toLowerCase() }}
                </p>
              </td>
              <td class="px-5 py-3">
                <div class="flex items-center justify-end gap-1.5">
                  <RouterLink :to="`/app/faturas/${inv.id}`" :class="iconBtn" :title="t('invoices.view')">
                    <IconBase name="eye" :size="15" />
                  </RouterLink>
                  <button
                    v-if="inv.status === 'rascunho'"
                    type="button"
                    :class="iconBtn"
                    :title="t('invoices.send')"
                    @click="onSend(inv.id)"
                  >
                    <IconBase name="mail" :size="15" />
                  </button>
                  <template v-if="inv.status === 'enviada'">
                    <button
                      type="button"
                      :class="iconBtn"
                      :title="t('invoiceDetail.registerPayment')"
                      @click="payTarget = inv"
                    >
                      <IconBase name="banknote" :size="15" />
                    </button>
                    <button
                      type="button"
                      :class="iconBtn"
                      :title="t('invoices.markPaid')"
                      @click="onMarkPaid(inv.id)"
                    >
                      <IconBase name="check-circle" :size="15" />
                    </button>
                  </template>
                  <button
                    v-if="inv.status === 'rascunho'"
                    type="button"
                    :class="iconBtn"
                    :title="t('common.edit')"
                    @click="editor.editInvoice(inv)"
                  >
                    <IconBase name="edit" :size="15" />
                  </button>
                  <button
                    type="button"
                    :class="iconBtn"
                    :title="t('invoices.duplicate')"
                    @click="onDuplicate(inv.id)"
                  >
                    <IconBase name="copy" :size="15" />
                  </button>
                  <button
                    v-if="inv.status !== 'cancelada' && inv.status !== 'paga'"
                    type="button"
                    :class="`${iconBtn} hover:text-error-500`"
                    :title="t('invoices.cancelInvoice')"
                    @click="onCancel(inv.id)"
                  >
                    <IconBase name="x" :size="15" />
                  </button>
                  <button
                    v-if="inv.status === 'rascunho'"
                    type="button"
                    :class="`${iconBtn} hover:text-error-500`"
                    :title="t('common.delete')"
                    @click="onDelete(inv.id)"
                  >
                    <IconBase name="trash" :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex items-center justify-between gap-3 border-t border-themed px-5 py-3 text-xs text-muted">
        <span>{{ t('invoices.count', { count: rows.length }) }}</span>
      </div>
    </div>

    <div class="mt-6">
      <Pagination :page="current" :total-pages="totalPages" @change="page = $event" />
    </div>
  </template>

  <DocumentEditorModal />
  <PaymentModal :open="payTarget !== null" :invoice="payTarget" @close="payTarget = null" @confirm="onPayment" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import Pagination from '@/components/ui/Pagination.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import InvoicePill from '@/components/iv/InvoicePill.vue'
import DocumentEditorModal from '@/components/iv/DocumentEditorModal.vue'
import PaymentModal from '@/components/iv/PaymentModal.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'
import { formatCurrency, formatDate } from '@/lib/format'
import {
  effectiveStatus,
  filterInvoices,
  invoiceBalance,
  invoicePaid,
  invoiceStatusCounts,
  invoiceTotal,
  isOverdue,
  overdueTotal,
  receivable,
  round2,
} from '@/data/query'
import type { Invoice, InvoiceStatus, Payment } from '@/data/types'

const STATUSES: InvoiceStatus[] = ['rascunho', 'enviada', 'paga', 'vencida', 'cancelada']
const PAGE_SIZE = 10

const { t, locale } = useI18n()
usePageTitle(() => t('invoices.title'))

const billing = useBillingStore()
const editor = useEditorStore()
const ui = useUiStore()

const search = ref('')
const status = ref<InvoiceStatus | 'todas'>('todas')
const clientId = ref('todos')
const from = ref('')
const to = ref('')
const page = ref(1)
const payTarget = ref<Invoice | null>(null)

const now = new Date()
const counts = computed(() => invoiceStatusCounts(billing.invoices, now))

const rows = computed(() => {
  const filtered = filterInvoices(
    billing.invoices,
    billing.clients,
    {
      search: search.value,
      status: status.value,
      clientId: clientId.value === 'todos' ? 'todos' : Number(clientId.value),
      from: from.value ? `${from.value}T00:00:00` : undefined,
      to: to.value ? `${to.value}T23:59:59` : undefined,
    },
    now
  )
  return [...filtered].sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime())
})

const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE_SIZE)))
const current = computed(() => Math.min(page.value, totalPages.value))
const pageRows = computed(() => rows.value.slice((current.value - 1) * PAGE_SIZE, current.value * PAGE_SIZE))

const summaryPaid = computed(() => round2(rows.value.reduce((sum, inv) => sum + invoicePaid(inv), 0)))

const summaryCards = computed(() => [
  { key: 'summaryOpen', value: receivable(rows.value), accent: 'text-brand-500', icon: 'receipt' },
  {
    key: 'summaryOverdue',
    value: overdueTotal(rows.value, now),
    accent: 'text-error-500',
    icon: 'alert-triangle',
  },
  { key: 'summaryPaid', value: summaryPaid.value, accent: 'text-success-600', icon: 'check-circle' },
])

const clientName = (id: number) => billing.clients.find((c) => c.id === id)?.name ?? '—'

const iconBtn =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600'

function setSearch(value: string) {
  search.value = value
  page.value = 1
}
function setStatus(value: InvoiceStatus | 'todas') {
  status.value = value
  page.value = 1
}
function setClientId(value: string) {
  clientId.value = value
  page.value = 1
}
function setFrom(value: string) {
  from.value = value
  page.value = 1
}
function setTo(value: string) {
  to.value = value
  page.value = 1
}

function onSend(id: number) {
  billing.sendInvoice(id)
  ui.notifySuccess(t('invoices.sent'))
}
function onMarkPaid(id: number) {
  billing.markPaid(id)
  ui.notifySuccess(t('invoices.paid'))
}
function onDuplicate(id: number) {
  const copy = billing.duplicateInvoice(id)
  if (copy) ui.notifySuccess(t('invoices.duplicated', { number: copy.number }))
}
function onCancel(id: number) {
  billing.cancelInvoice(id)
  ui.notifySuccess(t('invoices.cancelled'))
}
function onDelete(id: number) {
  if (window.confirm(t('invoices.confirmDelete'))) {
    billing.removeInvoice(id)
    ui.notifySuccess(t('invoices.deleted'))
  }
}
function onPayment(data: Omit<Payment, 'id'>) {
  if (!payTarget.value) return
  billing.registerPayment(payTarget.value.id, data)
  ui.notifySuccess(t('payments.registered'))
}
</script>
