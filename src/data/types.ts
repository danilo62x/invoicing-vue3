/* ─────────────────────────────────────────────────────────────────────────────
   Domínio de faturamento — Conta Certa
   Regra de ouro: `vencida` NUNCA é gravada. Ela é derivada de
   (status === 'enviada' && dueAt < agora) por `isOverdue()` / `effectiveStatus()`.
   ──────────────────────────────────────────────────────────────────────────── */

/** Status persistido de uma fatura. `vencida` só aparece como status *efetivo*. */
export type InvoiceStatus = 'rascunho' | 'enviada' | 'paga' | 'vencida' | 'cancelada'

/** Status que podem ser gravados em `Invoice.status` (sem o derivado). */
export type StoredInvoiceStatus = Exclude<InvoiceStatus, 'vencida'>

export type QuoteStatus = 'rascunho' | 'enviado' | 'aceito' | 'recusado' | 'expirado'

export type Cycle = 'mensal' | 'trimestral' | 'semestral' | 'anual'

export type PaymentMethod = 'pix' | 'transferencia' | 'cartao' | 'boleto'

export type DiscountKind = 'valor' | 'percentual'

export type ExpenseCategory =
  | 'software'
  | 'escritorio'
  | 'impostos'
  | 'servicos'
  | 'marketing'
  | 'transporte'
  | 'equipamento'
  | 'pessoal'

export interface Client {
  id: number
  name: string
  legalName: string
  taxId: string
  email: string
  phone: string
  address: string
  /** Prazo padrão de pagamento em dias (usado ao emitir a fatura). */
  paymentTermDays: number
  notes: string
}

export interface LineItem {
  description: string
  quantity: number
  unitPrice: number
  /** Alíquota do item, em porcentagem (ex.: 5 = 5%). */
  taxRate: number
}

export interface Payment {
  id: number
  at: string
  amount: number
  method: PaymentMethod
  note: string
}

export interface Invoice {
  id: number
  number: string
  clientId: number
  issuedAt: string
  dueAt: string
  items: LineItem[]
  discount: number
  discountKind: DiscountKind
  status: StoredInvoiceStatus
  payments: Payment[]
  notes: string
  terms: string
  recurringId: number | null
}

export interface Quote {
  id: number
  number: string
  clientId: number
  issuedAt: string
  validUntil: string
  items: LineItem[]
  discount: number
  discountKind: DiscountKind
  status: QuoteStatus
  notes: string
}

export interface Recurring {
  id: number
  clientId: number
  items: LineItem[]
  cycle: Cycle
  nextIssueAt: string
  active: boolean
  generatedInvoiceIds: number[]
}

export interface Expense {
  id: number
  at: string
  description: string
  category: ExpenseCategory
  amount: number
  deductible: boolean
  /** Nome do arquivo do comprovante anexado (mock). */
  receipt: string | null
  supplier: string
}

export interface CompanyProfile {
  name: string
  legalName: string
  taxId: string
  address: string
  email: string
  phone: string
  logoText: string
  invoicePrefix: string
  nextNumber: number
  /** Alíquota padrão sugerida ao criar um item novo, em %. */
  defaultTaxRate: number
  defaultTermDays: number
}

/* ── Tipos auxiliares de relatório ─────────────────────────────────────────── */

export interface MonthPoint {
  /** Chave `YYYY-MM`. */
  key: string
  /** Rótulo curto do mês (`mai/26`). */
  label: string
  revenue: number
  expenses: number
  net: number
}

export interface ClientRevenue {
  clientId: number
  name: string
  amount: number
  /** Participação no total, 0–100. */
  share: number
  invoices: number
}

export interface CategoryTotal {
  category: ExpenseCategory
  amount: number
  share: number
  count: number
}

export interface ServiceRevenue {
  description: string
  amount: number
  share: number
  quantity: number
}

export interface IncomeStatement {
  revenue: number
  taxes: number
  deductibleExpenses: number
  nonDeductibleExpenses: number
  totalExpenses: number
  grossProfit: number
  netProfit: number
  /** Margem líquida em %, 0 quando não há receita. */
  margin: number
}

export interface TaxEstimate {
  /** Base de cálculo: faturamento efetivamente recebido no período. */
  base: number
  /** Impostos destacados nos itens das faturas do período. */
  itemTaxes: number
  /** Estimativa do Simples Nacional sobre a base. */
  simples: number
  simplesRate: number
  /** Total a provisionar. */
  total: number
}
