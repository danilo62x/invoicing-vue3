<template>
  <div v-if="!invoice" class="surface-card rounded-2xl border">
    <EmptyState
      icon="receipt"
      :title="t('invoiceDetail.notFound')"
      :description="t('invoiceDetail.notFoundDesc')"
    >
      <template #action>
        <RouterLink
          to="/app/faturas"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="arrow-right" :size="16" />
          {{ t('invoiceDetail.back') }}
        </RouterLink>
      </template>
    </EmptyState>
  </div>

  <template v-else>
    <div class="no-print">
      <PageHeader
        :title="invoice.number"
        :subtitle="client?.name"
        :crumbs="[
          { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
          { label: t('invoices.title'), href: '/app/faturas' },
          { label: invoice.number },
        ]"
      >
        <template #action>
          <div class="flex flex-wrap items-center gap-2">
            <RouterLink to="/app/faturas" :class="actionBtn">
              <IconBase name="chevron-left" :size="16" />
              {{ t('common.back') }}
            </RouterLink>
            <button type="button" :class="actionBtn" @click="onPrint">
              <IconBase name="printer" :size="16" />
              {{ t('invoiceDetail.print') }}
            </button>
            <template v-if="invoice.status === 'rascunho'">
              <button type="button" :class="actionBtn" @click="editor.editInvoice(invoice)">
                <IconBase name="edit" :size="16" />
                {{ t('common.edit') }}
              </button>
              <button
                type="button"
                class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
                @click="onSend"
              >
                <IconBase name="mail" :size="16" />
                {{ t('invoices.send') }}
              </button>
            </template>
            <button
              v-if="invoice.status === 'enviada'"
              type="button"
              class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
              @click="payOpen = true"
            >
              <IconBase name="banknote" :size="16" />
              {{ t('invoiceDetail.registerPayment') }}
            </button>
          </div>
        </template>
      </PageHeader>
    </div>

    <div class="grid gap-6 xl:grid-cols-3">
      <!-- Documento -->
      <div class="xl:col-span-2">
        <InvoiceDocument :invoice="invoice" :client="client" :company="billing.company" />
      </div>

      <!-- Painel lateral — fora do papel -->
      <aside class="no-print space-y-6">
        <div class="surface-card rounded-2xl border p-5 md:p-6">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-base font-semibold text-heading">{{ t('invoiceDetail.summaryTitle') }}</h2>
            <InvoicePill :status="status" />
          </div>

          <dl class="mt-5 space-y-2 text-sm">
            <div class="flex justify-between text-muted">
              <dt>{{ t('items.total') }}</dt>
              <dd class="font-medium text-heading">{{ formatCurrency(total, locale) }}</dd>
            </div>
            <div class="flex justify-between text-muted">
              <dt>{{ t('document.paid') }}</dt>
              <dd class="font-medium text-success-600">{{ formatCurrency(paid, locale) }}</dd>
            </div>
            <div class="flex justify-between border-t border-themed pt-2 text-base font-bold text-heading">
              <dt>{{ t('document.balance') }}</dt>
              <dd>{{ formatCurrency(balance, locale) }}</dd>
            </div>
          </dl>

          <div class="mt-4 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div class="h-full rounded-full bg-success-500" :style="{ width: `${percent}%` }" />
          </div>
          <p class="mt-2 text-xs text-muted">{{ t('invoiceDetail.paidPercent', { count: percent }) }}</p>

          <p
            v-if="invoice.status === 'enviada'"
            :class="`mt-4 flex items-center gap-1.5 text-xs ${overdue ? 'text-error-500' : 'text-muted'}`"
          >
            <IconBase :name="overdue ? 'alert-triangle' : 'clock'" :size="14" />
            {{
              overdue
                ? t('invoiceDetail.overdueBy', { count: daysOverdue(invoice, now) })
                : t('invoiceDetail.dueIn', { count: Math.max(0, daysUntilDue(invoice, now)) })
            }}
          </p>

          <div class="mt-5 flex flex-wrap gap-2">
            <button v-if="invoice.status === 'enviada'" type="button" :class="actionBtn" @click="onMarkPaid">
              <IconBase name="check-circle" :size="16" />
              {{ t('invoices.markPaid') }}
            </button>
            <button type="button" :class="actionBtn" @click="onDuplicate">
              <IconBase name="copy" :size="16" />
              {{ t('invoices.duplicate') }}
            </button>
            <button
              v-if="invoice.status !== 'cancelada' && invoice.status !== 'paga'"
              type="button"
              :class="`${actionBtn} hover:text-error-500`"
              @click="onCancel"
            >
              <IconBase name="x" :size="16" />
              {{ t('invoices.cancelInvoice') }}
            </button>
          </div>
        </div>

        <!-- Pagamentos -->
        <div class="surface-card rounded-2xl border p-5 md:p-6">
          <h2 class="text-base font-semibold text-heading">{{ t('payments.history') }}</h2>
          <p v-if="invoice.payments.length === 0" class="mt-4 text-sm text-muted">{{ t('payments.empty') }}</p>
          <ul v-else class="mt-4 divide-y divide-[color:var(--tx-border)]">
            <li
              v-for="payment in invoice.payments"
              :key="payment.id"
              class="flex items-start justify-between gap-3 py-3"
            >
              <div class="min-w-0">
                <p class="text-sm font-medium text-heading">{{ formatCurrency(payment.amount, locale) }}</p>
                <p class="text-xs text-muted">{{ formatDate(payment.at, locale) }}</p>
                <p v-if="payment.note" class="mt-0.5 text-xs text-muted">{{ payment.note }}</p>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <MethodPill :method="payment.method" />
                <button
                  type="button"
                  :aria-label="t('common.remove')"
                  class="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:text-error-500"
                  @click="onRemovePayment(payment.id)"
                >
                  <IconBase name="trash" :size="14" />
                </button>
              </div>
            </li>
          </ul>
        </div>

        <!-- Histórico de status -->
        <div class="surface-card rounded-2xl border p-5 md:p-6">
          <h2 class="text-base font-semibold text-heading">{{ t('invoiceDetail.historyTitle') }}</h2>
          <ol class="mt-4 space-y-4">
            <li v-for="(entry, index) in timeline" :key="`${entry.at}-${index}`" class="flex gap-3">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-themed">
                <IconBase :name="entry.icon" :size="14" :class-name="entry.tone" />
              </span>
              <div class="min-w-0">
                <p class="text-sm text-body">{{ entry.label }}</p>
                <p class="text-xs text-muted">{{ formatDateTime(entry.at, locale) }}</p>
              </div>
            </li>
          </ol>
        </div>
      </aside>
    </div>

    <DocumentEditorModal />
    <PaymentModal :open="payOpen" :invoice="invoice" @close="payOpen = false" @confirm="onPayment" />
  </template>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/app/PageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import InvoiceDocument from '@/components/iv/InvoiceDocument.vue'
import PaymentModal from '@/components/iv/PaymentModal.vue'
import DocumentEditorModal from '@/components/iv/DocumentEditorModal.vue'
import InvoicePill from '@/components/iv/InvoicePill.vue'
import MethodPill from '@/components/iv/MethodPill.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format'
import {
  daysOverdue,
  daysUntilDue,
  effectiveStatus,
  invoiceBalance,
  invoicePaid,
  invoicePaidPercent,
  invoiceTotal,
  isOverdue,
} from '@/data/query'
import type { Payment } from '@/data/types'

interface TimelineEntry {
  at: string
  icon: string
  label: string
  tone: string
}

const { t, locale } = useI18n()
const route = useRoute()

const billing = useBillingStore()
const editor = useEditorStore()
const ui = useUiStore()

const payOpen = ref(false)
const now = new Date()

const invoiceId = computed(() => Number(route.params.id))
const invoice = computed(() => billing.invoices.find((inv) => inv.id === invoiceId.value))
const client = computed(() =>
  invoice.value ? billing.clients.find((c) => c.id === invoice.value!.clientId) : undefined
)

usePageTitle(() => (invoice.value ? invoice.value.number : t('invoiceDetail.notFound')))

const status = computed(() => (invoice.value ? effectiveStatus(invoice.value, now) : 'rascunho'))
const total = computed(() => (invoice.value ? invoiceTotal(invoice.value) : 0))
const paid = computed(() => (invoice.value ? invoicePaid(invoice.value) : 0))
const balance = computed(() => (invoice.value ? invoiceBalance(invoice.value) : 0))
const percent = computed(() => (invoice.value ? invoicePaidPercent(invoice.value) : 0))
const overdue = computed(() => (invoice.value ? isOverdue(invoice.value, now) : false))

const timeline = computed<TimelineEntry[]>(() => {
  const inv = invoice.value
  if (!inv) return []
  const entries: TimelineEntry[] = [
    { at: inv.issuedAt, icon: 'edit', label: t('invoiceDetail.timeline.created'), tone: 'text-muted' },
  ]
  if (inv.status !== 'rascunho') {
    entries.push({
      at: inv.issuedAt,
      icon: 'mail',
      label: t('invoiceDetail.timeline.sent'),
      tone: 'text-brand-500',
    })
  }
  for (const payment of inv.payments) {
    entries.push({
      at: payment.at,
      icon: 'banknote',
      label: t('invoiceDetail.timeline.payment', {
        amount: formatCurrency(payment.amount, locale.value),
        method: t(`paymentMethods.${payment.method}`),
      }),
      tone: 'text-success-600',
    })
  }
  if (isOverdue(inv, now)) {
    entries.push({
      at: inv.dueAt,
      icon: 'alert-triangle',
      label: t('invoiceDetail.timeline.overdue'),
      tone: 'text-error-500',
    })
  }
  if (inv.status === 'paga') {
    const last = inv.payments[inv.payments.length - 1]
    entries.push({
      at: last?.at ?? inv.dueAt,
      icon: 'check-circle',
      label: t('invoiceDetail.timeline.paid'),
      tone: 'text-success-600',
    })
  }
  if (inv.status === 'cancelada') {
    entries.push({
      at: inv.dueAt,
      icon: 'x',
      label: t('invoiceDetail.timeline.cancelled'),
      tone: 'text-error-500',
    })
  }
  return entries.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
})

const actionBtn =
  'inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-3.5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800'

function onPrint() {
  window.print()
}
function onSend() {
  if (!invoice.value) return
  billing.sendInvoice(invoice.value.id)
  ui.notifySuccess(t('invoices.sent'))
}
function onMarkPaid() {
  if (!invoice.value) return
  billing.markPaid(invoice.value.id)
  ui.notifySuccess(t('invoices.paid'))
}
function onDuplicate() {
  if (!invoice.value) return
  const copy = billing.duplicateInvoice(invoice.value.id)
  if (copy) ui.notifySuccess(t('invoices.duplicated', { number: copy.number }))
}
function onCancel() {
  if (!invoice.value) return
  billing.cancelInvoice(invoice.value.id)
  ui.notifySuccess(t('invoices.cancelled'))
}
function onRemovePayment(paymentId: number) {
  if (!invoice.value) return
  billing.removePayment(invoice.value.id, paymentId)
  ui.notifySuccess(t('payments.removed'))
}
function onPayment(data: Omit<Payment, 'id'>) {
  if (!invoice.value) return
  billing.registerPayment(invoice.value.id, data)
  ui.notifySuccess(t('payments.registered'))
}
</script>
