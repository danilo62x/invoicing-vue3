<template>
  <!--
    Registro de pagamento — total ou parcial. O parcial não muda o status da
    fatura (segue enviada); quem decide isso é `registerPayment` no store.
  -->
  <ModalBase
    :open="open && invoice !== null"
    :title="t('payments.title')"
    :subtitle="subtitle"
    @close="emit('close')"
  >
    <div v-if="invoice" class="space-y-4">
      <div class="rounded-xl border border-themed bg-gray-50 p-4 text-sm dark:bg-gray-900/40">
        <div class="flex justify-between text-muted">
          <span>{{ t('document.balance') }}</span>
          <span class="font-semibold text-heading">{{ formatCurrency(balance, locale) }}</span>
        </div>
      </div>

      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('payments.amount') }}</label>
        <input
          v-model.number="amount"
          type="number"
          :min="0"
          :max="balance"
          :step="10"
          :class="control"
        />
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            v-for="fraction in [0.25, 0.5, 1]"
            :key="fraction"
            type="button"
            class="rounded-lg border border-themed px-2.5 py-1 text-xs font-medium text-muted transition hover:text-brand-600"
            @click="amount = round2(balance * fraction)"
          >
            {{ fraction === 1 ? t('payments.full') : `${fraction * 100}%` }}
          </button>
        </div>
        <p
          v-if="remaining > 0 && value > 0"
          class="mt-2 flex items-center gap-1.5 text-xs text-warning-600 dark:text-warning-500"
        >
          <IconBase name="info" :size="13" />
          {{ t('payments.partialHint', { remaining: formatCurrency(remaining, locale) }) }}
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('payments.date') }}</label>
          <input v-model="date" type="date" :class="control" />
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('payments.method') }}</label>
          <select v-model="method" :class="control">
            <option v-for="m in METHODS" :key="m" :value="m">{{ t(`paymentMethods.${m}`) }}</option>
          </select>
        </div>
      </div>

      <div>
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('payments.note') }}</label>
        <input v-model="note" :placeholder="t('payments.notePlaceholder')" :class="control" />
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        @click="emit('close')"
      >
        {{ t('common.cancel') }}
      </button>
      <button
        type="button"
        :disabled="value <= 0"
        class="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
        @click="confirm"
      >
        {{ t('payments.confirm') }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalBase from '@/components/ui/ModalBase.vue'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency } from '@/lib/format'
import { invoiceBalance, invoiceTotal, round2 } from '@/data/query'
import type { Invoice, PaymentMethod } from '@/data/types'

const METHODS: PaymentMethod[] = ['pix', 'transferencia', 'cartao', 'boleto']

const props = defineProps<{
  open: boolean
  invoice: Invoice | null
}>()

const emit = defineEmits<{
  close: []
  confirm: [data: { at: string; amount: number; method: PaymentMethod; note: string }]
}>()

const { t, locale } = useI18n()

const balance = computed(() => (props.invoice ? invoiceBalance(props.invoice) : 0))

const subtitle = computed(() =>
  props.invoice
    ? t('payments.subtitle', {
        number: props.invoice.number,
        total: formatCurrency(invoiceTotal(props.invoice), locale.value),
      })
    : ''
)

const amount = ref(balance.value)
const method = ref<PaymentMethod>('pix')
const date = ref(new Date().toISOString().slice(0, 10))
const note = ref('')

watch(
  () => [props.open, props.invoice] as const,
  ([isOpen, invoice]) => {
    if (isOpen && invoice) {
      amount.value = invoiceBalance(invoice)
      method.value = 'pix'
      date.value = new Date().toISOString().slice(0, 10)
      note.value = ''
    }
  },
  { immediate: true }
)

const value = computed(() => round2(Math.min(Math.max(amount.value, 0), balance.value)))
const remaining = computed(() => round2(balance.value - value.value))

const control = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'

function confirm() {
  emit('confirm', {
    at: new Date(`${date.value}T12:00:00`).toISOString(),
    amount: value.value,
    method: method.value,
    note: note.value,
  })
  emit('close')
}
</script>
