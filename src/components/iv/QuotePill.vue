<template>
  <Badge :color="QUOTE_COLOR[status]" dot>{{ t(`quoteStatuses.${status}`) }}</Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Badge from '@/components/ui/Badge.vue'
import type { QuoteStatus } from '@/data/types'

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray'

defineProps<{ status: QuoteStatus }>()

const { t } = useI18n()

const QUOTE_COLOR: Record<QuoteStatus, Color> = {
  rascunho: 'gray',
  enviado: 'brand',
  aceito: 'success',
  recusado: 'error',
  expirado: 'warning',
}
</script>
