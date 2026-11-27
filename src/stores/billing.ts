import { defineStore } from 'pinia'
import { ref } from 'vue'
import { CLIENTS, COMPANY, EXPENSES, INVOICES, QUOTES, RECURRINGS } from '@/data/mock'
import {
  advanceCycle,
  invoiceBalance,
  invoiceTotal,
  nextInvoiceNumber,
  nextQuoteNumber,
  round2,
} from '@/data/query'
import type {
  Client,
  CompanyProfile,
  Expense,
  Invoice,
  Payment,
  Quote,
  Recurring,
} from '@/data/types'

const nextId = (rows: { id: number }[]) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1)

function addDays(iso: string, days: number): string {
  const d = new Date(iso)
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export type NewInvoice = Omit<Invoice, 'id' | 'number' | 'payments' | 'status'> &
  Partial<Pick<Invoice, 'status' | 'payments'>>

export type NewQuote = Omit<Quote, 'id' | 'number'>

const seed = () => ({
  company: { ...COMPANY },
  clients: CLIENTS.map((c) => ({ ...c })),
  invoices: INVOICES.map((i) => ({
    ...i,
    items: i.items.map((it) => ({ ...it })),
    payments: i.payments.map((p) => ({ ...p })),
  })),
  quotes: QUOTES.map((q) => ({ ...q, items: q.items.map((it) => ({ ...it })) })),
  recurrings: RECURRINGS.map((r) => ({
    ...r,
    items: r.items.map((it) => ({ ...it })),
    generatedInvoiceIds: [...r.generatedInvoiceIds],
  })),
  expenses: EXPENSES.map((e) => ({ ...e })),
})

export const useBillingStore = defineStore(
  'iv-data',
  () => {
    const initial = seed()

    const company = ref<CompanyProfile>(initial.company)
    const clients = ref<Client[]>(initial.clients)
    const invoices = ref<Invoice[]>(initial.invoices)
    const quotes = ref<Quote[]>(initial.quotes)
    const recurrings = ref<Recurring[]>(initial.recurrings)
    const expenses = ref<Expense[]>(initial.expenses)

    /* ── Empresa ─────────────────────────────────────────────────────────── */
    function updateCompany(patch: Partial<CompanyProfile>) {
      company.value = { ...company.value, ...patch }
    }

    /* ── Clientes ────────────────────────────────────────────────────────── */
    function addClient(data: Omit<Client, 'id'>): Client {
      const client: Client = { ...data, id: nextId(clients.value) }
      clients.value = [...clients.value, client]
      return client
    }
    function updateClient(id: number, patch: Partial<Client>) {
      clients.value = clients.value.map((c) => (c.id === id ? { ...c, ...patch } : c))
    }
    function removeClient(id: number) {
      clients.value = clients.value.filter((c) => c.id !== id)
    }

    /* ── Faturas ─────────────────────────────────────────────────────────── */
    function addInvoice(data: NewInvoice): Invoice {
      const invoice: Invoice = {
        status: 'rascunho',
        payments: [],
        ...data,
        id: nextId(invoices.value),
        number: nextInvoiceNumber(company.value),
      }
      invoices.value = [invoice, ...invoices.value]
      company.value = { ...company.value, nextNumber: company.value.nextNumber + 1 }
      return invoice
    }
    function updateInvoice(id: number, patch: Partial<Invoice>) {
      invoices.value = invoices.value.map((i) => (i.id === id ? { ...i, ...patch } : i))
    }
    function removeInvoice(id: number) {
      invoices.value = invoices.value.filter((i) => i.id !== id)
    }
    function sendInvoice(id: number) {
      invoices.value = invoices.value.map((i) =>
        i.id === id && i.status === 'rascunho' ? { ...i, status: 'enviada' } : i
      )
    }
    function cancelInvoice(id: number) {
      invoices.value = invoices.value.map((i) => (i.id === id ? { ...i, status: 'cancelada' } : i))
    }
    function duplicateInvoice(id: number): Invoice | null {
      const source = invoices.value.find((i) => i.id === id)
      if (!source) return null
      const issuedAt = new Date().toISOString()
      const client = clients.value.find((c) => c.id === source.clientId)
      const copy: Invoice = {
        ...source,
        id: nextId(invoices.value),
        number: nextInvoiceNumber(company.value),
        issuedAt,
        dueAt: addDays(issuedAt, client?.paymentTermDays ?? company.value.defaultTermDays),
        status: 'rascunho',
        payments: [],
        items: source.items.map((it) => ({ ...it })),
        recurringId: null,
      }
      invoices.value = [copy, ...invoices.value]
      company.value = { ...company.value, nextNumber: company.value.nextNumber + 1 }
      return copy
    }
    /** Quita o saldo restante e marca como paga. */
    function markPaid(id: number, method: Payment['method'] = 'pix') {
      const invoice = invoices.value.find((i) => i.id === id)
      if (!invoice) return
      const balance = invoiceBalance(invoice)
      const payments =
        balance > 0
          ? [
              ...invoice.payments,
              {
                id: nextId(invoice.payments),
                at: new Date().toISOString(),
                amount: balance,
                method,
                note: '',
              },
            ]
          : invoice.payments
      invoices.value = invoices.value.map((i) => (i.id === id ? { ...i, payments, status: 'paga' } : i))
    }
    /** Pagamento parcial mantém a fatura como enviada; quitação total marca paga. */
    function registerPayment(id: number, data: Omit<Payment, 'id'>) {
      invoices.value = invoices.value.map((invoice) => {
        if (invoice.id !== id) return invoice
        const payment: Payment = { ...data, id: nextId(invoice.payments), amount: round2(data.amount) }
        const payments = [...invoice.payments, payment]
        const paid = round2(payments.reduce((sum, p) => sum + p.amount, 0))
        // Parcial mantém a fatura enviada; só quita quando cobre o total.
        const status = paid >= invoiceTotal(invoice) ? 'paga' : 'enviada'
        return { ...invoice, payments, status }
      })
    }
    function removePayment(invoiceId: number, paymentId: number) {
      invoices.value = invoices.value.map((invoice) => {
        if (invoice.id !== invoiceId) return invoice
        const payments = invoice.payments.filter((p) => p.id !== paymentId)
        const paid = round2(payments.reduce((sum, p) => sum + p.amount, 0))
        const status =
          invoice.status === 'cancelada' || invoice.status === 'rascunho'
            ? invoice.status
            : paid >= invoiceTotal(invoice)
              ? 'paga'
              : 'enviada'
        return { ...invoice, payments, status }
      })
    }

    /* ── Orçamentos ──────────────────────────────────────────────────────── */
    function addQuote(data: NewQuote): Quote {
      const quote: Quote = {
        ...data,
        id: nextId(quotes.value),
        number: nextQuoteNumber(company.value, quotes.value),
      }
      quotes.value = [quote, ...quotes.value]
      return quote
    }
    function updateQuote(id: number, patch: Partial<Quote>) {
      quotes.value = quotes.value.map((q) => (q.id === id ? { ...q, ...patch } : q))
    }
    function removeQuote(id: number) {
      quotes.value = quotes.value.filter((q) => q.id !== id)
    }
    function acceptQuote(id: number) {
      quotes.value = quotes.value.map((q) => (q.id === id ? { ...q, status: 'aceito' } : q))
    }
    function rejectQuote(id: number) {
      quotes.value = quotes.value.map((q) => (q.id === id ? { ...q, status: 'recusado' } : q))
    }
    /** Gera a fatura a partir do orçamento e o marca como aceito. */
    function convertQuoteToInvoice(id: number): Invoice | null {
      const quote = quotes.value.find((q) => q.id === id)
      if (!quote) return null
      const client = clients.value.find((c) => c.id === quote.clientId)
      const issuedAt = new Date().toISOString()
      const invoice: Invoice = {
        id: nextId(invoices.value),
        number: nextInvoiceNumber(company.value),
        clientId: quote.clientId,
        issuedAt,
        dueAt: addDays(issuedAt, client?.paymentTermDays ?? company.value.defaultTermDays),
        items: quote.items.map((it) => ({ ...it })),
        discount: quote.discount,
        discountKind: quote.discountKind,
        status: 'rascunho',
        payments: [],
        notes: quote.notes,
        terms: `Origem: orçamento ${quote.number}.`,
        recurringId: null,
      }
      invoices.value = [invoice, ...invoices.value]
      quotes.value = quotes.value.map((q) => (q.id === id ? { ...q, status: 'aceito' } : q))
      company.value = { ...company.value, nextNumber: company.value.nextNumber + 1 }
      return invoice
    }

    /* ── Recorrentes ─────────────────────────────────────────────────────── */
    function addRecurring(data: Omit<Recurring, 'id' | 'generatedInvoiceIds'>): Recurring {
      const recurring: Recurring = { ...data, id: nextId(recurrings.value), generatedInvoiceIds: [] }
      recurrings.value = [...recurrings.value, recurring]
      return recurring
    }
    function updateRecurring(id: number, patch: Partial<Recurring>) {
      recurrings.value = recurrings.value.map((r) => (r.id === id ? { ...r, ...patch } : r))
    }
    function removeRecurring(id: number) {
      recurrings.value = recurrings.value.filter((r) => r.id !== id)
    }
    function toggleRecurringActive(id: number) {
      recurrings.value = recurrings.value.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    }
    /** Emite a próxima fatura da assinatura e avança o ciclo. */
    function generateInvoiceFromRecurring(id: number): Invoice | null {
      const recurring = recurrings.value.find((r) => r.id === id)
      if (!recurring) return null
      const client = clients.value.find((c) => c.id === recurring.clientId)
      const issuedAt = new Date().toISOString()
      const invoice: Invoice = {
        id: nextId(invoices.value),
        number: nextInvoiceNumber(company.value),
        clientId: recurring.clientId,
        issuedAt,
        dueAt: addDays(issuedAt, client?.paymentTermDays ?? company.value.defaultTermDays),
        items: recurring.items.map((it) => ({ ...it })),
        discount: 0,
        discountKind: 'valor',
        status: 'enviada',
        payments: [],
        notes: '',
        terms: `Assinatura ${recurring.cycle}.`,
        recurringId: recurring.id,
      }
      invoices.value = [invoice, ...invoices.value]
      company.value = { ...company.value, nextNumber: company.value.nextNumber + 1 }
      recurrings.value = recurrings.value.map((r) =>
        r.id === id
          ? {
              ...r,
              nextIssueAt: advanceCycle(r.nextIssueAt, r.cycle),
              generatedInvoiceIds: [...r.generatedInvoiceIds, invoice.id],
            }
          : r
      )
      return invoice
    }

    /* ── Despesas ────────────────────────────────────────────────────────── */
    function addExpense(data: Omit<Expense, 'id'>): Expense {
      const expense: Expense = { ...data, id: nextId(expenses.value) }
      expenses.value = [expense, ...expenses.value]
      return expense
    }
    function updateExpense(id: number, patch: Partial<Expense>) {
      expenses.value = expenses.value.map((e) => (e.id === id ? { ...e, ...patch } : e))
    }
    function removeExpense(id: number) {
      expenses.value = expenses.value.filter((e) => e.id !== id)
    }
    function toggleDeductible(id: number) {
      expenses.value = expenses.value.map((e) => (e.id === id ? { ...e, deductible: !e.deductible } : e))
    }

    function reset() {
      const fresh = seed()
      company.value = fresh.company
      clients.value = fresh.clients
      invoices.value = fresh.invoices
      quotes.value = fresh.quotes
      recurrings.value = fresh.recurrings
      expenses.value = fresh.expenses
    }

    return {
      company,
      clients,
      invoices,
      quotes,
      recurrings,
      expenses,
      updateCompany,
      addClient,
      updateClient,
      removeClient,
      addInvoice,
      updateInvoice,
      removeInvoice,
      sendInvoice,
      cancelInvoice,
      duplicateInvoice,
      markPaid,
      registerPayment,
      removePayment,
      addQuote,
      updateQuote,
      removeQuote,
      acceptQuote,
      rejectQuote,
      convertQuoteToInvoice,
      addRecurring,
      updateRecurring,
      removeRecurring,
      toggleRecurringActive,
      generateInvoiceFromRecurring,
      addExpense,
      updateExpense,
      removeExpense,
      toggleDeductible,
      reset,
    }
  },
  {
    persist: {
      key: 'iv-data',
      pick: ['company', 'clients', 'invoices', 'quotes', 'recurrings', 'expenses'],
    },
  }
)
