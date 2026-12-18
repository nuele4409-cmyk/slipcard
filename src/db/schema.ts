import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Money columns are INTEGER minor units. Rates are INTEGER basis points.
 * Quantities are INTEGER thousandths. No REAL columns anywhere.
 */

export const business = sqliteTable('business', {
  id: integer('id').primaryKey(), // always 1
  name: text('name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  email: text('email').notNull().default(''),
  address: text('address').notNull().default(''),
  /** Small PNG/JPEG data URI, inlined into PDFs (iOS cannot load file URLs there). */
  logoDataUri: text('logo_data_uri'),
  bankName: text('bank_name').notNull().default(''),
  accountName: text('account_name').notNull().default(''),
  accountNumber: text('account_number').notNull().default(''),
  paymentNote: text('payment_note').notNull().default(''),
  currency: text('currency').notNull().default('USD'),
  taxLabel: text('tax_label').notNull().default('VAT'),
  taxRateBp: integer('tax_rate_bp').notNull().default(0),
  invoicePrefix: text('invoice_prefix').notNull().default('INV-'),
  receiptPrefix: text('receipt_prefix').notNull().default('RCT-'),
  nextInvoiceNo: integer('next_invoice_no').notNull().default(1),
  nextReceiptNo: integer('next_receipt_no').notNull().default(1),
  templateId: text('template_id').notNull().default('minimal'),
  updatedAt: integer('updated_at').notNull(),
  // v2: global
  taxId: text('tax_id').notNull().default(''),
  /** Which payout rail prints on invoices: local bank, IBAN + SWIFT, or a payment link. */
  payoutKind: text('payout_kind').$type<PayoutKind>().notNull().default('bank'),
  /** Sort code (UK) or routing number (US); empty for NUBAN-style accounts. */
  bankCode: text('bank_code').notNull().default(''),
  iban: text('iban').notNull().default(''),
  swift: text('swift').notNull().default(''),
  payLink: text('pay_link').notNull().default(''),
  payLinkProvider: text('pay_link_provider').notNull().default(''),
  /** Typed signature, set in a script face above "Authorised signature". Empty = no signature. */
  signatureName: text('signature_name').notNull().default(''),
});

export type PayoutKind = 'bank' | 'iban' | 'link';

export const clients = sqliteTable(
  'clients',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull().default(''),
    email: text('email').notNull().default(''),
    address: text('address').notNull().default(''),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    /** Default billing currency; empty = the business's base currency. */
    currency: text('currency').notNull().default(''),
    /** VAT No., EIN, TIN... printed under the client on documents. */
    taxId: text('tax_id').notNull().default(''),
  },
  (t) => [index('clients_name_idx').on(t.name)],
);

export const savedItems = sqliteTable(
  'saved_items',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    unitPriceMinor: integer('unit_price_minor').notNull(),
    currency: text('currency').notNull(),
    useCount: integer('use_count').notNull().default(0),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('saved_items_name_idx').on(t.name)],
);

export type DocKind = 'invoice' | 'receipt';
export type DocStatus = 'unpaid' | 'paid';

export const documents = sqliteTable(
  'documents',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<DocKind>().notNull(),
    number: text('number').notNull(),
    status: text('status').$type<DocStatus>().notNull(),
    clientId: text('client_id'),
    // Snapshot of the customer at issue time, so later directory edits
    // never change a document that was already sent.
    clientName: text('client_name').notNull().default(''),
    clientPhone: text('client_phone').notNull().default(''),
    clientEmail: text('client_email').notNull().default(''),
    clientAddress: text('client_address').notNull().default(''),
    issueDate: text('issue_date').notNull(), // YYYY-MM-DD
    dueDate: text('due_date'), // YYYY-MM-DD
    currency: text('currency').notNull(),
    discountType: text('discount_type').$type<'none' | 'percent' | 'amount'>().notNull().default('none'),
    discountValue: integer('discount_value').notNull().default(0),
    taxLabel: text('tax_label').notNull().default('VAT'),
    taxRateBp: integer('tax_rate_bp').notNull().default(0),
    notes: text('notes').notNull().default(''),
    templateId: text('template_id').notNull().default('minimal'),
    paymentMethod: text('payment_method').notNull().default(''),
    // Cached totals for list views and dashboard sums.
    subtotalMinor: integer('subtotal_minor').notNull().default(0),
    discountMinor: integer('discount_minor').notNull().default(0),
    taxMinor: integer('tax_minor').notNull().default(0),
    totalMinor: integer('total_minor').notNull().default(0),
    paidAt: integer('paid_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    // v2: global
    clientTaxId: text('client_tax_id').notNull().default(''),
    /** The business's base currency when this document was saved. */
    baseCurrency: text('base_currency').notNull().default(''),
    /** Base units per 1 unit of `currency`, × 10^6 (see lib/money RATE_SCALE). */
    fxRateMicro: integer('fx_rate_micro').notNull().default(1000000),
    /** totalMinor converted to the base currency at fxRateMicro. Used for every roll-up. */
    baseTotalMinor: integer('base_total_minor').notNull().default(0),
    /** Transfer / processor reference shown on receipts. */
    paymentRef: text('payment_ref').notNull().default(''),
  },
  (t) => [
    index('documents_created_idx').on(t.createdAt),
    index('documents_status_idx').on(t.status),
    index('documents_client_idx').on(t.clientId),
  ],
);

export const lineItems = sqliteTable(
  'line_items',
  {
    id: text('id').primaryKey(),
    documentId: text('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    description: text('description').notNull(),
    qtyMilli: integer('qty_milli').notNull(),
    unitPriceMinor: integer('unit_price_minor').notNull(),
    amountMinor: integer('amount_minor').notNull(),
  },
  (t) => [index('line_items_doc_idx').on(t.documentId)],
);

export type Business = typeof business.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type SavedItem = typeof savedItems.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type LineItem = typeof lineItems.$inferSelect;
