<template>
  <!--
    Documento imprimível da fatura. A classe `print-document` é o alvo do
    `@media print` em `assets/styles/print.css`: no papel sai só este bloco.
  -->
  <article class="print-document surface-card rounded-2xl border p-6 shadow-theme-sm md:p-10">
    <!-- Cabeçalho: emitente × número -->
    <header class="flex flex-col gap-6 border-b border-themed pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex gap-4">
        <span
          class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white"
        >
          {{ company.logoText }}
        </span>
        <div>
          <h2 class="text-lg font-bold text-heading">{{ company.name }}</h2>
          <p class="text-xs text-muted">{{ company.legalName }}</p>
          <p class="mt-1 text-xs text-muted">{{ t('document.taxId') }}: {{ company.taxId }}</p>
          <p class="max-w-xs text-xs text-muted">{{ company.address }}</p>
          <p class="text-xs text-muted">{{ company.email }} · {{ company.phone }}</p>
        </div>
      </div>

      <div class="sm:text-right">
        <p class="text-xs uppercase tracking-wider text-muted">{{ t('document.invoice') }}</p>
        <p class="text-title-sm font-bold text-heading">{{ invoice.number }}</p>
        <div class="mt-2 flex sm:justify-end">
          <InvoicePill :status="status" />
        </div>
        <dl class="mt-3 space-y-0.5 text-xs text-muted">
          <div class="flex gap-2 sm:justify-end">
            <dt>{{ t('document.issuedAt') }}:</dt>
            <dd class="font-medium text-body">{{ formatDate(invoice.issuedAt, lang) }}</dd>
          </div>
          <div class="flex gap-2 sm:justify-end">
            <dt>{{ t('document.dueAt') }}:</dt>
            <dd class="font-medium text-body">{{ formatDate(invoice.dueAt, lang) }}</dd>
          </div>
        </dl>
      </div>
    </header>

    <!-- Tomador -->
    <section class="grid gap-6 border-b border-themed py-6 sm:grid-cols-2">
      <div>
        <p class="text-xs uppercase tracking-wider text-muted">{{ t('document.billTo') }}</p>
        <p class="mt-2 text-base font-semibold text-heading">{{ client?.name ?? '—' }}</p>
        <template v-if="client">
          <p class="text-xs text-muted">{{ client.legalName }}</p>
          <p class="mt-1 text-xs text-muted">{{ t('document.taxId') }}: {{ client.taxId }}</p>
          <p class="max-w-xs text-xs text-muted">{{ client.address }}</p>
          <p class="text-xs text-muted">{{ client.email }} · {{ client.phone }}</p>
        </template>
      </div>
      <div class="sm:text-right">
        <p class="text-xs uppercase tracking-wider text-muted">{{ t('document.amountDue') }}</p>
        <p class="mt-2 text-title-sm font-bold text-heading">{{ formatCurrency(balance, lang) }}</p>
        <p v-if="paid > 0 && balance > 0" class="mt-1 text-xs text-warning-600 dark:text-warning-500">
          {{
            t('document.partialNotice', {
              paid: formatCurrency(paid, lang),
              total: formatCurrency(total, lang),
            })
          }}
        </p>
        <p v-if="balance === 0 && total > 0" class="mt-1 text-xs text-success-600">
          {{ t('document.settled') }}
        </p>
      </div>
    </section>

    <!-- Itens -->
    <section class="py-6">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[560px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
              <th class="py-2 pr-4 font-medium">{{ t('items.description') }}</th>
              <th class="w-20 py-2 pr-4 text-right font-medium">{{ t('items.quantity') }}</th>
              <th class="w-32 py-2 pr-4 text-right font-medium">{{ t('items.unitPrice') }}</th>
              <th class="w-20 py-2 pr-4 text-right font-medium">{{ t('items.taxRate') }}</th>
              <th class="w-36 py-2 text-right font-medium">{{ t('items.lineTotal') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[color:var(--tx-border)]">
            <tr v-for="(item, index) in invoice.items" :key="index">
              <td class="py-3 pr-4 text-body">{{ item.description }}</td>
              <td class="py-3 pr-4 text-right text-body">{{ item.quantity }}</td>
              <td class="py-3 pr-4 text-right text-body">{{ formatCurrency(item.unitPrice, lang) }}</td>
              <td class="py-3 pr-4 text-right text-muted">{{ item.taxRate }}%</td>
              <td class="py-3 text-right font-medium text-heading">{{ formatCurrency(lineTotal(item), lang) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-6 flex justify-end">
        <dl class="w-full max-w-xs space-y-2 text-sm">
          <div class="flex justify-between text-muted">
            <dt>{{ t('items.subtotal') }}</dt>
            <dd>{{ formatCurrency(subtotal, lang) }}</dd>
          </div>
          <div class="flex justify-between text-muted">
            <dt>{{ t('items.taxes') }}</dt>
            <dd>{{ formatCurrency(tax, lang) }}</dd>
          </div>
          <div v-if="discount > 0" class="flex justify-between text-muted">
            <dt>
              {{ t('items.discount') }}
              <template v-if="invoice.discountKind === 'percentual'"> ({{ invoice.discount }}%)</template>
            </dt>
            <dd>−{{ formatCurrency(discount, lang) }}</dd>
          </div>
          <div class="flex justify-between border-t border-themed pt-2 text-base font-bold text-heading">
            <dt>{{ t('items.total') }}</dt>
            <dd>{{ formatCurrency(total, lang) }}</dd>
          </div>
          <template v-if="paid > 0">
            <div class="flex justify-between text-success-600">
              <dt>{{ t('document.paid') }}</dt>
              <dd>−{{ formatCurrency(paid, lang) }}</dd>
            </div>
            <div class="flex justify-between border-t border-themed pt-2 font-semibold text-heading">
              <dt>{{ t('document.balance') }}</dt>
              <dd>{{ formatCurrency(balance, lang) }}</dd>
            </div>
          </template>
        </dl>
      </div>
    </section>

    <!-- Condições -->
    <footer
      v-if="invoice.terms || invoice.notes"
      class="space-y-3 border-t border-themed pt-6 text-xs text-muted"
    >
      <div v-if="invoice.terms">
        <p class="font-semibold text-heading">{{ t('document.terms') }}</p>
        <p class="mt-1">{{ invoice.terms }}</p>
      </div>
      <div v-if="invoice.notes">
        <p class="font-semibold text-heading">{{ t('document.notes') }}</p>
        <p class="mt-1">{{ invoice.notes }}</p>
      </div>
      <p class="flex items-center gap-1.5 pt-2">
        <IconBase name="shield-check" :size="13" />
        {{ t('document.legalNote') }}
      </p>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency, formatDate } from '@/lib/format'
import {
  effectiveStatus,
  invoiceBalance,
  invoiceDiscountValue,
  invoicePaid,
  invoiceSubtotal,
  invoiceTax,
  invoiceTotal,
  lineTotal,
} from '@/data/query'
import type { Client, CompanyProfile, Invoice } from '@/data/types'
import InvoicePill from './InvoicePill.vue'

const props = defineProps<{
  invoice: Invoice
  client?: Client
  company: CompanyProfile
}>()

const { t, locale } = useI18n()

const lang = computed(() => locale.value)

const subtotal = computed(() => invoiceSubtotal(props.invoice))
const tax = computed(() => invoiceTax(props.invoice))
const discount = computed(() => invoiceDiscountValue(props.invoice))
const total = computed(() => invoiceTotal(props.invoice))
const paid = computed(() => invoicePaid(props.invoice))
const balance = computed(() => invoiceBalance(props.invoice))
const status = computed(() => effectiveStatus(props.invoice))
</script>
