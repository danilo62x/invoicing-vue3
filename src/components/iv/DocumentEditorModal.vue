<template>
  <!--
    Modal único de edição de fatura e de orçamento — os dois documentos têm a
    mesma estrutura de itens, então compartilham o rascunho em `stores/editor`.
  -->
  <ModalBase
    :open="editor.open && editor.draft !== null"
    size="xl"
    :title="modalTitle"
    :subtitle="t('editor.subtitle', { total: formatCurrency(total, locale) })"
    @close="editor.discard()"
  >
    <div v-if="editor.draft" class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.client') }}</label>
          <select :value="editor.draft.clientId || ''" :class="control" @change="onClientChange">
            <option value="">{{ t('editor.pickClient') }}</option>
            <option v-for="c in billing.clients" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.issuedAt') }}</label>
          <input
            type="date"
            :value="editor.draft.issuedAt"
            :class="control"
            @input="editor.setField('issuedAt', ($event.target as HTMLInputElement).value)"
          />
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">
            {{ isInvoice ? t('editor.dueAt') : t('editor.validUntil') }}
          </label>
          <input
            type="date"
            :value="editor.draft.endAt"
            :class="control"
            @input="editor.setField('endAt', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>

      <InvoiceItemsEditor
        :items="editor.draft.items"
        :discount="editor.draft.discount"
        :discount-kind="editor.draft.discountKind"
        :default-tax-rate="billing.company.defaultTaxRate"
        @items-change="editor.setItems($event)"
        @discount-change="editor.setField('discount', $event)"
        @discount-kind-change="editor.setField('discountKind', $event)"
      />

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.notes') }}</label>
          <textarea
            :rows="3"
            :value="editor.draft.notes"
            :placeholder="t('editor.notesPlaceholder')"
            class="w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body focus-ring"
            @input="editor.setField('notes', ($event.target as HTMLTextAreaElement).value)"
          />
        </div>
        <div v-if="isInvoice">
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.terms') }}</label>
          <textarea
            :rows="3"
            :value="editor.draft.terms"
            :placeholder="t('editor.termsPlaceholder')"
            class="w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body focus-ring"
            @input="editor.setField('terms', ($event.target as HTMLTextAreaElement).value)"
          />
        </div>
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        @click="editor.discard()"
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
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalBase from '@/components/ui/ModalBase.vue'
import InvoiceItemsEditor from './InvoiceItemsEditor.vue'
import { useEditorStore } from '@/stores/editor'
import { useBillingStore } from '@/stores/billing'
import { useUiStore } from '@/stores/ui'
import { invoiceTotal } from '@/data/query'
import { formatCurrency } from '@/lib/format'

/** `YYYY-MM-DD` do input date → ISO no meio-dia (evita virar o dia por fuso). */
function toIso(date: string): string {
  return new Date(`${date}T12:00:00`).toISOString()
}

const emit = defineEmits<{ saved: [id: number] }>()

const { t, locale } = useI18n()

const editor = useEditorStore()
const billing = useBillingStore()
const ui = useUiStore()

const isInvoice = computed(() => editor.draft?.kind === 'fatura')

const total = computed(() =>
  editor.draft
    ? invoiceTotal({
        items: editor.draft.items,
        discount: editor.draft.discount,
        discountKind: editor.draft.discountKind,
      })
    : 0
)

const modalTitle = computed(() => {
  if (isInvoice.value) return editor.draft?.id ? t('editor.editInvoice') : t('editor.newInvoice')
  return editor.draft?.id ? t('editor.editQuote') : t('editor.newQuote')
})

const control = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'

function onClientChange(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value)
  editor.setClient(
    id,
    billing.clients.find((c) => c.id === id)
  )
}

function save() {
  const draft = editor.draft
  if (!draft) return
  if (!draft.clientId) {
    ui.notifyError(t('editor.pickClient'))
    return
  }
  if (draft.items.length === 0 || draft.items.every((i) => !i.description.trim())) {
    ui.notifyError(t('editor.needItems'))
    return
  }

  if (draft.kind === 'fatura') {
    if (draft.id) {
      billing.updateInvoice(draft.id, {
        clientId: draft.clientId,
        issuedAt: toIso(draft.issuedAt),
        dueAt: toIso(draft.endAt),
        items: draft.items,
        discount: draft.discount,
        discountKind: draft.discountKind,
        notes: draft.notes,
        terms: draft.terms,
      })
      ui.notifySuccess(t('editor.savedInvoice'))
      emit('saved', draft.id)
    } else {
      const created = billing.addInvoice({
        clientId: draft.clientId,
        issuedAt: toIso(draft.issuedAt),
        dueAt: toIso(draft.endAt),
        items: draft.items,
        discount: draft.discount,
        discountKind: draft.discountKind,
        notes: draft.notes,
        terms: draft.terms,
        recurringId: null,
        status: 'rascunho',
      })
      ui.notifySuccess(t('editor.createdInvoice', { number: created.number }))
      emit('saved', created.id)
    }
  } else {
    if (draft.id) {
      billing.updateQuote(draft.id, {
        clientId: draft.clientId,
        issuedAt: toIso(draft.issuedAt),
        validUntil: toIso(draft.endAt),
        items: draft.items,
        discount: draft.discount,
        discountKind: draft.discountKind,
        notes: draft.notes,
      })
      ui.notifySuccess(t('editor.savedQuote'))
      emit('saved', draft.id)
    } else {
      const created = billing.addQuote({
        clientId: draft.clientId,
        issuedAt: toIso(draft.issuedAt),
        validUntil: toIso(draft.endAt),
        items: draft.items,
        discount: draft.discount,
        discountKind: draft.discountKind,
        status: 'rascunho',
        notes: draft.notes,
      })
      ui.notifySuccess(t('editor.createdQuote', { number: created.number }))
      emit('saved', created.id)
    }
  }
  editor.discard()
}
</script>
