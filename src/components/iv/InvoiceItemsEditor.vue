<template>
  <!--
    Editor de itens da fatura/orçamento: quantidade, valor unitário, alíquota por
    item e desconto em valor ou percentual. Os totais vêm de `data/query.ts` —
    a tela nunca faz conta própria.
  -->
  <div class="space-y-4">
    <div class="overflow-x-auto rounded-xl border border-themed">
      <table class="w-full min-w-[680px] text-sm">
        <thead>
          <tr class="border-b border-themed text-left text-xs uppercase tracking-wider text-muted">
            <th class="px-4 py-3 font-medium">{{ t('items.description') }}</th>
            <th class="w-24 px-4 py-3 font-medium">{{ t('items.quantity') }}</th>
            <th class="w-36 px-4 py-3 font-medium">{{ t('items.unitPrice') }}</th>
            <th class="w-28 px-4 py-3 font-medium">{{ t('items.taxRate') }}</th>
            <th class="w-36 px-4 py-3 text-right font-medium">{{ t('items.lineTotal') }}</th>
            <th v-if="!readOnly" class="w-12 px-2 py-3" />
          </tr>
        </thead>
        <tbody class="divide-y divide-[color:var(--tx-border)]">
          <tr v-for="(item, index) in items" :key="index">
            <td class="px-4 py-2">
              <span v-if="readOnly" class="text-body">{{ item.description }}</span>
              <input
                v-else
                :value="item.description"
                :placeholder="t('items.descriptionPlaceholder')"
                :class="cell"
                @input="patch(index, { description: ($event.target as HTMLInputElement).value })"
              />
            </td>
            <td class="px-4 py-2">
              <span v-if="readOnly" class="text-body">{{ item.quantity }}</span>
              <input
                v-else
                type="number"
                :min="0"
                :step="1"
                :value="item.quantity"
                :class="cell"
                @input="
                  patch(index, {
                    quantity: Math.max(0, Number(($event.target as HTMLInputElement).value) || 0),
                  })
                "
              />
            </td>
            <td class="px-4 py-2">
              <span v-if="readOnly" class="text-body">{{ formatCurrency(item.unitPrice, locale) }}</span>
              <input
                v-else
                type="number"
                :min="0"
                :step="10"
                :value="item.unitPrice"
                :class="cell"
                @input="
                  patch(index, {
                    unitPrice: Math.max(0, Number(($event.target as HTMLInputElement).value) || 0),
                  })
                "
              />
            </td>
            <td class="px-4 py-2">
              <span v-if="readOnly" class="text-body">{{ item.taxRate }}%</span>
              <div v-else class="relative">
                <input
                  type="number"
                  :min="0"
                  :max="100"
                  :step="0.5"
                  :value="item.taxRate"
                  :class="`${cell} pr-7`"
                  @input="
                    patch(index, {
                      taxRate: Math.min(100, Math.max(0, Number(($event.target as HTMLInputElement).value) || 0)),
                    })
                  "
                />
                <span class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted">
                  %
                </span>
              </div>
            </td>
            <td class="px-4 py-2 text-right font-medium text-heading">
              {{ formatCurrency(lineTotal(item), locale) }}
            </td>
            <td v-if="!readOnly" class="px-2 py-2">
              <button
                type="button"
                class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500"
                :aria-label="t('common.remove')"
                @click="emit('itemsChange', items.filter((_, i) => i !== index))"
              >
                <IconBase name="trash" :size="16" />
              </button>
            </td>
          </tr>
          <tr v-if="items.length === 0">
            <td :colspan="readOnly ? 5 : 6" class="px-4 py-6 text-center text-sm text-muted">
              {{ t('items.empty') }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <button
      v-if="!readOnly"
      type="button"
      class="inline-flex h-9 items-center gap-2 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
      @click="
        emit('itemsChange', [...items, { description: '', quantity: 1, unitPrice: 0, taxRate: defaultTaxRate }])
      "
    >
      <IconBase name="plus" :size="16" />
      {{ t('items.add') }}
    </button>

    <div class="ml-auto w-full max-w-sm space-y-2 rounded-xl border border-themed p-4 text-sm">
      <div class="flex justify-between text-muted">
        <span>{{ t('items.subtotal') }}</span>
        <span>{{ formatCurrency(subtotal, locale) }}</span>
      </div>
      <div class="flex justify-between text-muted">
        <span>{{ t('items.taxes') }}</span>
        <span>{{ formatCurrency(tax, locale) }}</span>
      </div>
      <div class="flex items-center justify-between gap-3 text-muted">
        <span>{{ t('items.discount') }}</span>
        <span v-if="readOnly">
          {{
            discountKind === 'percentual'
              ? `${discount}% · ${formatCurrency(discountValue, locale)}`
              : formatCurrency(discountValue, locale)
          }}
        </span>
        <span v-else class="flex items-center gap-2">
          <input
            type="number"
            :min="0"
            :step="discountKind === 'percentual' ? 1 : 10"
            :value="discount"
            class="h-8 w-24 rounded-lg border border-themed bg-transparent px-2 text-right text-sm text-body focus-ring"
            @input="emit('discountChange', Math.max(0, Number(($event.target as HTMLInputElement).value) || 0))"
          />
          <select
            :value="discountKind"
            class="h-8 rounded-lg border border-themed bg-transparent px-2 text-sm text-body focus-ring"
            @change="emit('discountKindChange', ($event.target as HTMLSelectElement).value as DiscountKind)"
          >
            <option value="valor">{{ t('items.discountValue') }}</option>
            <option value="percentual">%</option>
          </select>
        </span>
      </div>
      <p v-if="!readOnly && discountKind === 'percentual' && discountValue > 0" class="text-right text-xs text-muted">
        −{{ formatCurrency(discountValue, locale) }}
      </p>
      <div class="flex justify-between border-t border-themed pt-2 text-base font-bold text-heading">
        <span>{{ t('items.total') }}</span>
        <span>{{ formatCurrency(total, locale) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency } from '@/lib/format'
import { invoiceDiscountValue, invoiceSubtotal, invoiceTax, invoiceTotal, lineTotal } from '@/data/query'
import type { DiscountKind, LineItem } from '@/data/types'

const props = withDefaults(
  defineProps<{
    items: LineItem[]
    discount: number
    discountKind: DiscountKind
    defaultTaxRate?: number
    readOnly?: boolean
  }>(),
  { defaultTaxRate: 0, readOnly: false }
)

const emit = defineEmits<{
  itemsChange: [items: LineItem[]]
  discountChange: [discount: number]
  discountKindChange: [kind: DiscountKind]
}>()

const { t, locale } = useI18n()

const doc = computed(() => ({
  items: props.items,
  discount: props.discount,
  discountKind: props.discountKind,
}))

const subtotal = computed(() => invoiceSubtotal(doc.value))
const tax = computed(() => invoiceTax(doc.value))
const discountValue = computed(() => invoiceDiscountValue(doc.value))
const total = computed(() => invoiceTotal(doc.value))

const cell = 'h-9 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'

function patch(index: number, next: Partial<LineItem>) {
  emit(
    'itemsChange',
    props.items.map((item, i) => (i === index ? { ...item, ...next } : item))
  )
}
</script>
