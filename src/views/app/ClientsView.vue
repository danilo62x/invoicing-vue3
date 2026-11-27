<template>
  <PageHeader
    :title="t('clients.title')"
    :subtitle="t('clients.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('clients.title') },
    ]"
  >
    <template #action>
      <button
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        @click="draft = { ...EMPTY }"
      >
        <IconBase name="plus" :size="16" />
        {{ t('clients.new') }}
      </button>
    </template>
  </PageHeader>

  <FilterBar :search="search" :search-placeholder="t('common.search')" @update:search="search = $event" />

  <div v-if="rows.length === 0" class="surface-card rounded-2xl border">
    <EmptyState icon="users" :title="t('clients.empty')" :description="t('clients.emptyDesc')" />
  </div>

  <div v-else class="surface-card overflow-hidden rounded-2xl border">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[880px] text-sm">
        <thead>
          <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
            <th class="px-5 py-3 font-medium">{{ t('clients.name') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('clients.taxId') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('clients.email') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('clients.paymentTerm') }}</th>
            <th class="px-5 py-3 text-right font-medium">{{ t('clients.open') }}</th>
            <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[color:var(--tx-border)]">
          <tr v-for="client in rows" :key="client.id" class="hover:bg-gray-50 dark:hover:bg-white/5">
            <td class="px-5 py-3">
              <button
                type="button"
                class="text-left font-medium text-heading hover:text-brand-600"
                @click="statementId = client.id"
              >
                {{ client.name }}
              </button>
              <p class="text-xs text-muted">{{ client.legalName }}</p>
            </td>
            <td class="px-5 py-3 text-muted">{{ client.taxId }}</td>
            <td class="px-5 py-3 text-muted">{{ client.email }}</td>
            <td class="px-5 py-3 text-muted">{{ client.paymentTermDays }} {{ t('clients.days') }}</td>
            <td class="px-5 py-3 text-right">
              <span :class="summaryFor(client.id).overdue > 0 ? 'font-medium text-error-500' : 'text-heading'">
                {{ formatCurrency(summaryFor(client.id).open, locale) }}
              </span>
            </td>
            <td class="px-5 py-3">
              <div class="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  :class="iconBtn"
                  :title="t('clients.viewStatement')"
                  @click="statementId = client.id"
                >
                  <IconBase name="list" :size="15" />
                </button>
                <button type="button" :class="iconBtn" :title="t('common.edit')" @click="draft = { ...client }">
                  <IconBase name="edit" :size="15" />
                </button>
                <button
                  type="button"
                  :class="`${iconBtn} hover:text-error-500`"
                  :title="t('common.remove')"
                  @click="onDelete(client.id)"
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

  <!-- Cadastro -->
  <ModalBase
    :open="draft !== null"
    size="lg"
    :title="draft?.id ? t('common.edit') : t('clients.new')"
    @close="draft = null"
  >
    <div v-if="draft" class="grid gap-4 sm:grid-cols-2">
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.name') }}</label>
        <input v-model="draft.name" :class="control" />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.legalName') }}</label>
        <input v-model="draft.legalName" :class="control" />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.taxId') }}</label>
        <input v-model="draft.taxId" placeholder="00.000.000/0001-00" :class="control" />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">
          {{ t('clients.paymentTerm') }} ({{ t('clients.days') }})
        </label>
        <input
          type="number"
          :min="0"
          :max="180"
          :value="draft.paymentTermDays"
          :class="control"
          @input="draft.paymentTermDays = Math.max(0, Number(($event.target as HTMLInputElement).value) || 0)"
        />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.email') }}</label>
        <input v-model="draft.email" type="email" :class="control" />
      </div>
      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.phone') }}</label>
        <input v-model="draft.phone" :class="control" />
      </div>
      <div class="sm:col-span-2">
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.address') }}</label>
        <input v-model="draft.address" :class="control" />
      </div>
      <div class="sm:col-span-2">
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('clients.notes') }}</label>
        <textarea
          v-model="draft.notes"
          :rows="3"
          class="w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body focus-ring"
        />
      </div>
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

  <!-- Extrato -->
  <Drawer
    :open="statementId !== null"
    width="max-w-lg"
    :title="statementClient?.name ?? ''"
    :subtitle="statementClient?.legalName"
    @close="statementId = null"
  >
    <div v-if="statement && statementClient" class="space-y-6">
      <dl class="grid grid-cols-2 gap-3 text-sm">
        <div v-for="row in statementCards" :key="row.label" class="rounded-xl border border-themed p-3">
          <dt class="text-xs text-muted">{{ row.label }}</dt>
          <dd :class="`mt-1 font-semibold ${row.tone}`">{{ formatCurrency(row.value, locale) }}</dd>
        </div>
      </dl>

      <div class="rounded-xl border border-themed p-4 text-xs text-muted">
        <p>{{ t('clients.taxId') }}: {{ statementClient.taxId }}</p>
        <p class="mt-1">{{ statementClient.address }}</p>
        <p class="mt-1">{{ statementClient.email }} · {{ statementClient.phone }}</p>
        <p class="mt-1">
          {{ t('clients.paymentTerm') }}: {{ statementClient.paymentTermDays }} {{ t('clients.days') }}
        </p>
        <p v-if="statementClient.notes" class="mt-2 italic">{{ statementClient.notes }}</p>
      </div>

      <div>
        <div class="flex items-baseline justify-between gap-3">
          <h3 class="text-sm font-semibold text-heading">{{ t('clients.statement') }}</h3>
          <span class="text-xs text-muted">
            {{ t('clients.invoiceCount', { count: statement.invoices.length }) }}
          </span>
        </div>
        <p v-if="statement.invoices.length === 0" class="mt-3 text-sm text-muted">
          {{ t('clients.noInvoices') }}
        </p>
        <ul v-else class="mt-3 divide-y divide-[color:var(--tx-border)]">
          <li v-for="inv in statement.invoices" :key="inv.id" class="flex items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <RouterLink
                :to="`/app/faturas/${inv.id}`"
                class="text-sm font-medium text-heading hover:text-brand-600"
                @click="statementId = null"
              >
                {{ inv.number }}
              </RouterLink>
              <p class="text-xs text-muted">{{ formatDate(inv.issuedAt, locale) }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <InvoicePill :status="effectiveStatus(inv, now)" />
              <div class="text-right">
                <p class="text-sm font-medium text-heading">{{ formatCurrency(invoiceTotal(inv), locale) }}</p>
                <p v-if="invoiceBalance(inv) > 0 && inv.status === 'enviada'" class="text-xs text-muted">
                  {{ formatCurrency(invoiceBalance(inv), locale) }}
                </p>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </Drawer>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Drawer from '@/components/ui/Drawer.vue'
import IconBase from '@/components/ui/IconBase.vue'
import InvoicePill from '@/components/iv/InvoicePill.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useBillingStore } from '@/stores/billing'
import { useUiStore } from '@/stores/ui'
import { formatCurrency, formatDate } from '@/lib/format'
import { clientStatement, effectiveStatus, invoiceBalance, invoiceTotal } from '@/data/query'
import type { Client } from '@/data/types'

type Draft = Omit<Client, 'id'> & { id: number | null }

const EMPTY: Draft = {
  id: null,
  name: '',
  legalName: '',
  taxId: '',
  email: '',
  phone: '',
  address: '',
  paymentTermDays: 15,
  notes: '',
}

const { t, locale } = useI18n()
usePageTitle(() => t('clients.title'))

const billing = useBillingStore()
const ui = useUiStore()

const search = ref('')
const draft = ref<Draft | null>(null)
const statementId = ref<number | null>(null)

const now = new Date()

const rows = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return billing.clients
  return billing.clients.filter((c) =>
    `${c.name} ${c.legalName} ${c.taxId} ${c.email}`.toLowerCase().includes(term)
  )
})

const summaryFor = (id: number) => clientStatement(billing.invoices, id, now)

const statementClient = computed(() => billing.clients.find((c) => c.id === statementId.value))
const statement = computed(() =>
  statementId.value ? clientStatement(billing.invoices, statementId.value, now) : null
)

const statementCards = computed(() => {
  const s = statement.value
  if (!s) return []
  return [
    { label: t('clients.billed'), value: s.billed, tone: 'text-heading' },
    { label: t('clients.received'), value: s.received, tone: 'text-success-600' },
    { label: t('clients.open'), value: s.open, tone: 'text-brand-600' },
    { label: t('clients.overdue'), value: s.overdue, tone: 'text-error-500' },
  ]
})

function save() {
  if (!draft.value || !draft.value.name.trim()) return
  const { id, ...data } = draft.value
  if (id) {
    billing.updateClient(id, data)
    ui.notifySuccess(t('clients.saved'))
  } else {
    billing.addClient(data)
    ui.notifySuccess(t('clients.created'))
  }
  draft.value = null
}

function onDelete(id: number) {
  if (window.confirm(t('clients.confirmDelete'))) {
    billing.removeClient(id)
    ui.notifySuccess(t('clients.deleted'))
  }
}

const control = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'
const iconBtn =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600'
</script>
