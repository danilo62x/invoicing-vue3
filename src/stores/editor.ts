import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Client, CompanyProfile, DiscountKind, Invoice, LineItem, Quote } from '@/data/types'

export type EditorKind = 'fatura' | 'orcamento'

export interface EditorDraft {
  kind: EditorKind
  /** `null` quando é um documento novo. */
  id: number | null
  clientId: number
  issuedAt: string
  /** Vencimento da fatura ou validade do orçamento. */
  endAt: string
  items: LineItem[]
  discount: number
  discountKind: DiscountKind
  notes: string
  terms: string
}

function isoDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  return d.toISOString().slice(0, 10)
}

function addDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return isoDate(d)
}

export const useEditorStore = defineStore(
  'iv-editor',
  () => {
    const draft = ref<EditorDraft | null>(null)
    const open = ref(false)

    function startInvoice(company: CompanyProfile, client?: Client) {
      const term = client?.paymentTermDays ?? company.defaultTermDays
      open.value = true
      draft.value = {
        kind: 'fatura',
        id: null,
        clientId: client?.id ?? 0,
        issuedAt: isoDate(new Date()),
        endAt: addDays(term),
        items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: company.defaultTaxRate }],
        discount: 0,
        discountKind: 'valor',
        notes: '',
        terms: `Pagamento em até ${term} dias corridos.`,
      }
    }

    function startQuote(company: CompanyProfile, client?: Client) {
      open.value = true
      draft.value = {
        kind: 'orcamento',
        id: null,
        clientId: client?.id ?? 0,
        issuedAt: isoDate(new Date()),
        endAt: addDays(15),
        items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: company.defaultTaxRate }],
        discount: 0,
        discountKind: 'valor',
        notes: '',
        terms: '',
      }
    }

    function editInvoice(invoice: Invoice) {
      open.value = true
      draft.value = {
        kind: 'fatura',
        id: invoice.id,
        clientId: invoice.clientId,
        issuedAt: isoDate(invoice.issuedAt),
        endAt: isoDate(invoice.dueAt),
        items: invoice.items.map((it) => ({ ...it })),
        discount: invoice.discount,
        discountKind: invoice.discountKind,
        notes: invoice.notes,
        terms: invoice.terms,
      }
    }

    function editQuote(quote: Quote) {
      open.value = true
      draft.value = {
        kind: 'orcamento',
        id: quote.id,
        clientId: quote.clientId,
        issuedAt: isoDate(quote.issuedAt),
        endAt: isoDate(quote.validUntil),
        items: quote.items.map((it) => ({ ...it })),
        discount: quote.discount,
        discountKind: quote.discountKind,
        notes: quote.notes,
        terms: '',
      }
    }

    function setClient(clientId: number, client?: Client) {
      if (!draft.value) return
      // Trocar o cliente reprograma o vencimento pelo prazo padrão dele.
      const endAt =
        draft.value.kind === 'fatura' && client ? addDays(client.paymentTermDays) : draft.value.endAt
      draft.value = { ...draft.value, clientId, endAt }
    }

    function setField<K extends keyof EditorDraft>(key: K, value: EditorDraft[K]) {
      if (!draft.value) return
      draft.value = { ...draft.value, [key]: value }
    }

    function setItems(items: LineItem[]) {
      if (!draft.value) return
      draft.value = { ...draft.value, items }
    }

    function addItem(defaultTaxRate: number) {
      if (!draft.value) return
      draft.value = {
        ...draft.value,
        items: [...draft.value.items, { description: '', quantity: 1, unitPrice: 0, taxRate: defaultTaxRate }],
      }
    }

    function updateItem(index: number, patch: Partial<LineItem>) {
      if (!draft.value) return
      draft.value = {
        ...draft.value,
        items: draft.value.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      }
    }

    function removeItem(index: number) {
      if (!draft.value) return
      draft.value = { ...draft.value, items: draft.value.items.filter((_, i) => i !== index) }
    }

    function close() {
      open.value = false
    }

    function discard() {
      open.value = false
      draft.value = null
    }

    return {
      draft,
      open,
      startInvoice,
      startQuote,
      editInvoice,
      editQuote,
      setClient,
      setField,
      setItems,
      addItem,
      updateItem,
      removeItem,
      close,
      discard,
    }
  },
  {
    persist: {
      key: 'iv-editor',
      pick: ['draft', 'open'],
    },
  }
)
