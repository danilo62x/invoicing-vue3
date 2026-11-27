<template>
  <Badge :color="INVOICE_COLOR[status]" :icon="INVOICE_ICON[status]">
    {{ t(`invoiceStatuses.${status}`) }}
  </Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Badge from '@/components/ui/Badge.vue'
import type { InvoiceStatus } from '@/data/types'

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray'

/** Status da fatura já resolvido (passe `effectiveStatus(invoice)`, não `invoice.status`). */
defineProps<{ status: InvoiceStatus }>()

const { t } = useI18n()

const INVOICE_COLOR: Record<InvoiceStatus, Color> = {
  rascunho: 'gray',
  enviada: 'brand',
  paga: 'success',
  vencida: 'error',
  cancelada: 'gray',
}

const INVOICE_ICON: Record<InvoiceStatus, string> = {
  rascunho: 'edit',
  enviada: 'mail',
  paga: 'check-circle',
  vencida: 'alert-triangle',
  cancelada: 'x',
}
</script>
