<template>
  <Badge color="gray" :icon="METHOD_ICON[method]">{{ t(`paymentMethods.${method}`) }}</Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Badge from '@/components/ui/Badge.vue'
import type { PaymentMethod } from '@/data/types'

defineProps<{ method: PaymentMethod }>()

const { t } = useI18n()

const METHOD_ICON: Record<PaymentMethod, string> = {
  pix: 'pix',
  transferencia: 'banknote',
  cartao: 'credit-card',
  boleto: 'barcode',
}
</script>
