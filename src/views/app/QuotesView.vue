<template>
  <PageHeader
    :title="t('quotes.title')"
    :subtitle="t('quotes.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('quotes.title') },
    ]"
  >
    <template #action>
      <button
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="editor.startQuote(billing.company)"
      >
        <IconBase name="plus" :size="16" />
        {{ t('quotes.new') }}
      </button>
    </template>
  </PageHeader>

  <div class="mb-5 grid gap-4 sm:grid-cols-3">
    <div v-for="card in summaryCards" :key="card.label" class="surface-card flex items-center gap-4 rounded-xl border p-4">
      <span
        :class="`flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800 ${card.accent}`"
      >
        <IconBase :name="card.icon" :size="18" />
      </span>
      <div>
        <p class="text-xs text-muted">{{ card.label }}</p>
        <p class="text-base font-semibold text-heading">{{ card.value }}</p>
      </div>
    </div>
  </div>

  <FilterBar :search="search" :search-placeholder="t('invoices.searchPlaceholder')" @update:search="search = $event">
    <FilterSelect
      :value="status"
      :label="t('common.status')"
      @update:value="status = $event as QuoteStatus | 'todos'"
    >
      <option value="todos">{{ t('invoices.allStatuses') }}</option>
      <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`quoteStatuses.${s}`) }}</option>
    </FilterSelect>
  </FilterBar>

  <div v-if="rows.length === 0" class="surface-card rounded-2xl border">
    <EmptyState icon="file-text" :title="t('quotes.empty')" :description="t('quotes.emptyDesc')" />
  </div>

  <div v-else class="surface-card overflow-hidden rounded-2xl border">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[820px] text-sm">
        <thead>
          <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
            <th class="px-5 py-3 font-medium">{{ t('quotes.number') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('invoices.client') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('invoices.issuedAt') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('quotes.validUntil') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('common.status') }}</th>
            <th class="px-5 py-3 text-right font-medium">{{ t('items.total') }}</th>
            <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[color:var(--tx-border)]">
          <tr v-for="quote in rows" :key="quote.id" class="hover:bg-gray-50 dark:hover:bg-white/5">
            <td class="px-5 py-3">
              <button type="button" class="font-medium text-heading hover:text-brand-600" @click="preview = quote">
                {{ quote.number }}
              </button>
            </td>
            <td class="px-5 py-3 text-body">{{ clientName(quote.clientId) }}</td>
            <td class="px-5 py-3 text-muted">{{ formatDate(quote.issuedAt, locale) }}</td>
            <td class="px-5 py-3 text-muted">{{ formatDate(quote.validUntil, locale) }}</td>
            <td class="px-5 py-3">
              <QuotePill :status="quote.status" />
            </td>
            <td class="px-5 py-3 text-right font-medium text-heading">
              {{ formatCurrency(invoiceTotal(quote), locale) }}
            </td>
            <td class="px-5 py-3">
              <div class="flex items-center justify-end gap-1.5">
                <button type="button" :class="actionBtn" :title="t('common.details')" @click="preview = quote">
                  <IconBase name="eye" :size="15" />
                </button>
                <button
                  v-if="quote.status === 'rascunho' || quote.status === 'enviado'"
                  type="button"
                  :class="actionBtn"
                  :title="t('common.edit')"
                  @click="editor.editQuote(quote)"
                >
                  <IconBase name="edit" :size="15" />
                </button>
                <template v-if="quote.status === 'enviado'">
                  <button
                    type="button"
                    :class="`${actionBtn} hover:text-success-600`"
                    :title="t('quotes.accept')"
                    @click="onAccept(quote.id)"
                  >
                    <IconBase name="check" :size="15" />
                  </button>
                  <button
                    type="button"
                    :class="`${actionBtn} hover:text-error-500`"
                    :title="t('quotes.reject')"
                    @click="onReject(quote.id)"
                  >
                    <IconBase name="x" :size="15" />
                  </button>
                </template>
                <button
                  v-if="quote.status !== 'recusado'"
                  type="button"
                  :class="actionBtn"
                  :title="t('quotes.convert')"
                  @click="onConvert(quote.id)"
                >
                  <IconBase name="receipt" :size="15" />
                </button>
                <button
                  type="button"
                  :class="`${actionBtn} hover:text-error-500`"
                  :title="t('common.delete')"
                  @click="onDelete(quote.id)"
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

  <!-- Pré-visualização somente leitura -->
  <ModalBase
    :open="preview !== null"
    size="xl"
    :title="preview ? `${preview.number} · ${clientName(preview.clientId)}` : ''"
    :subtitle="preview ? `${t('quotes.validUntil')}: ${formatDate(preview.validUntil, locale)}` : undefined"
    @close="preview = null"
  >
    <div v-if="preview" class="space-y-4">
      <div class="flex flex-wrap items-center gap-3">
        <QuotePill :status="preview.status" />
        <span class="text-xs text-muted">
          {{ t('invoices.issuedAt') }}: {{ formatDate(preview.issuedAt, locale) }}
        </span>
      </div>
      <InvoiceItemsEditor
        read-only
        :items="preview.items"
        :discount="preview.discount"
        :discount-kind="preview.discountKind"
      />
      <div v-if="preview.notes" class="rounded-xl border border-themed p-4 text-sm text-muted">
        <p class="font-medium text-heading">{{ t('document.notes') }}</p>
        <p class="mt-1">{{ preview.notes }}</p>
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        @click="preview = null"
      >
        {{ t('common.close') }}
      </button>
      <button
        v-if="preview && preview.status !== 'recusado'"
        type="button"
        class="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="onConvertFromPreview"
      >
        {{ t('quotes.convert') }}
      </button>
    </template>
  </ModalBase>

  <DocumentEditorModal />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import IconBase from '@/components/ui/IconBase.vue'
import QuotePill from '@/components/iv/QuotePill.vue'
import DocumentEditorModal from '@/components/iv/DocumentEditorModal.vue'
import InvoiceItemsEditor from '@/components/iv/InvoiceItemsEditor.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'
import { formatCurrency, formatDate } from '@/lib/format'
import { invoiceTotal, round2 } from '@/data/query'
import type { Quote, QuoteStatus } from '@/data/types'

const STATUSES: QuoteStatus[] = ['rascunho', 'enviado', 'aceito', 'recusado', 'expirado']

const { t, locale } = useI18n()
usePageTitle(() => t('quotes.title'))

const billing = useBillingStore()
const editor = useEditorStore()
const ui = useUiStore()

const search = ref('')
const status = ref<QuoteStatus | 'todos'>('todos')
const preview = ref<Quote | null>(null)

const clientName = (id: number) => billing.clients.find((c) => c.id === id)?.name ?? '—'

const rows = computed(() => {
  const term = search.value.trim().toLowerCase()
  return billing.quotes
    .filter((q) => {
      if (status.value !== 'todos' && q.status !== status.value) return false
      if (!term) return true
      return `${q.number} ${clientName(q.clientId)} ${q.notes}`.toLowerCase().includes(term)
    })
    .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime())
})

const openQuotes = computed(() => billing.quotes.filter((q) => q.status === 'enviado'))
const acceptedQuotes = computed(() => billing.quotes.filter((q) => q.status === 'aceito'))
const negotiationValue = computed(() => round2(openQuotes.value.reduce((sum, q) => sum + invoiceTotal(q), 0)))

const summaryCards = computed(() => [
  {
    label: t('quotes.summaryOpen'),
    value: String(openQuotes.value.length),
    icon: 'file-text',
    accent: 'text-brand-500',
  },
  {
    label: t('quotes.summaryAccepted'),
    value: String(acceptedQuotes.value.length),
    icon: 'check-circle',
    accent: 'text-success-600',
  },
  {
    label: t('quotes.summaryValue'),
    value: formatCurrency(negotiationValue.value, locale.value),
    icon: 'dollar',
    accent: 'text-warning-600',
  },
])

const actionBtn =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600'

function onAccept(id: number) {
  billing.acceptQuote(id)
  ui.notifySuccess(t('quotes.accepted'))
}
function onReject(id: number) {
  billing.rejectQuote(id)
  ui.notifySuccess(t('quotes.rejected'))
}
function onConvert(id: number) {
  const invoice = billing.convertQuoteToInvoice(id)
  if (invoice) ui.notifySuccess(t('quotes.converted', { number: invoice.number }))
}
function onConvertFromPreview() {
  if (!preview.value) return
  onConvert(preview.value.id)
  preview.value = null
}
function onDelete(id: number) {
  if (window.confirm(t('quotes.confirmDelete'))) {
    billing.removeQuote(id)
    ui.notifySuccess(t('quotes.deleted'))
  }
}
</script>
