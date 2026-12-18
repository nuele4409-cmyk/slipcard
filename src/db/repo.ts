import { and, asc, desc, eq, gte, isNotNull, like, lt, or, sql } from 'drizzle-orm';
import { getLocales } from 'expo-localization';

import { currencyForRegion, indicativeRate } from '@/lib/currencies';
import { convertMinor, parseRate, RATE_SCALE } from '@/lib/money';
import { isoDate, parseIsoDate } from '@/lib/dates';
import { computeTotals, type DiscountType } from '@/lib/totals';
import { db, newId, notifyChange } from './client';
import {
  business,
  clients,
  documents,
  lineItems,
  savedItems,
  type Business,
  type Client,
  type DocKind,
  type DocStatus,
  type Document,
  type LineItem,
  type SavedItem,
} from './schema';

const now = () => Date.now();

// ---------------------------------------------------------------------------
// Business profile (single row)
// ---------------------------------------------------------------------------

export function getBusiness(): Business {
  const row = db.select().from(business).where(eq(business.id, 1)).get();
  if (row) return row;
  const region = getLocales()[0]?.regionCode ?? null;
  const currency = currencyForRegion(region);
  const defaults = {
    id: 1,
    currency,
    taxLabel: currency === 'NGN' || currency === 'GHS' || currency === 'ZAR' || currency === 'KES' || currency === 'GBP' ? 'VAT' : 'Tax',
    templateId: 'forest',
    updatedAt: now(),
  };
  db.insert(business).values(defaults).onConflictDoNothing().run();
  return db.select().from(business).where(eq(business.id, 1)).get()!;
}

export type BusinessPatch = Partial<Omit<Business, 'id' | 'updatedAt'>>;

export function updateBusiness(patch: BusinessPatch) {
  getBusiness();
  db.update(business)
    .set({ ...patch, updatedAt: now() })
    .where(eq(business.id, 1))
    .run();
  notifyChange();
}

export function hasBusinessDetails(b: Business): boolean {
  return Boolean(b.name.trim());
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------

export function listClients(search = ''): Client[] {
  const q = search.trim();
  const where = q ? or(like(clients.name, `%${q}%`), like(clients.phone, `%${q}%`)) : undefined;
  return db.select().from(clients).where(where).orderBy(asc(sql`lower(${clients.name})`)).all();
}

export function getClient(id: string): Client | undefined {
  return db.select().from(clients).where(eq(clients.id, id)).get();
}

export type ClientInput = Pick<Client, 'name' | 'phone' | 'email' | 'address'> & Partial<Pick<Client, 'currency' | 'taxId'>>;

export function saveClient(input: ClientInput, id?: string): string {
  const values = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    address: input.address.trim(),
    currency: input.currency ?? '',
    taxId: (input.taxId ?? '').trim(),
  };
  if (id) {
    db.update(clients).set({ ...values, updatedAt: now() }).where(eq(clients.id, id)).run();
  } else {
    id = newId();
    db.insert(clients).values({ id, ...values, createdAt: now(), updatedAt: now() }).run();
  }
  notifyChange();
  return id;
}

export function deleteClient(id: string) {
  // Documents keep their own snapshot of the customer, so only unlink them.
  db.transaction((tx) => {
    tx.update(documents).set({ clientId: null }).where(eq(documents.clientId, id)).run();
    tx.delete(clients).where(eq(clients.id, id)).run();
  });
  notifyChange();
}

export function clientStats(id: string) {
  const row = db
    .select({
      count: sql<number>`count(*)`,
      unpaid: sql<number>`coalesce(sum(case when ${documents.status} = 'unpaid' then ${documents.baseTotalMinor} else 0 end), 0)`,
    })
    .from(documents)
    .where(eq(documents.clientId, id))
    .get();
  return { count: row?.count ?? 0, unpaidMinor: row?.unpaid ?? 0 };
}

/** Everything billed to a client, newest first, with the base-currency total. */
export function clientHistory(id: string) {
  const docs = db.select().from(documents).where(eq(documents.clientId, id)).orderBy(desc(documents.createdAt)).all();
  const billedMinor = docs.reduce((n, d) => n + d.baseTotalMinor, 0);
  const owedMinor = docs.reduce((n, d) => n + (d.status === 'unpaid' ? d.baseTotalMinor : 0), 0);
  return { docs, billedMinor, owedMinor };
}

// ---------------------------------------------------------------------------
// Saved items
// ---------------------------------------------------------------------------

export function listSavedItems(search = ''): SavedItem[] {
  const q = search.trim();
  return db
    .select()
    .from(savedItems)
    .where(q ? like(savedItems.name, `%${q}%`) : undefined)
    .orderBy(desc(savedItems.useCount), asc(sql`lower(${savedItems.name})`))
    .all();
}

export function getSavedItem(id: string) {
  return db.select().from(savedItems).where(eq(savedItems.id, id)).get();
}

export function saveSavedItem(input: { name: string; unitPriceMinor: number; currency: string }, id?: string): string {
  const values = { name: input.name.trim(), unitPriceMinor: input.unitPriceMinor, currency: input.currency };
  if (id) {
    db.update(savedItems).set({ ...values, updatedAt: now() }).where(eq(savedItems.id, id)).run();
  } else {
    id = newId();
    db.insert(savedItems).values({ id, ...values, createdAt: now(), updatedAt: now() }).run();
  }
  notifyChange();
  return id;
}

export function deleteSavedItem(id: string) {
  db.delete(savedItems).where(eq(savedItems.id, id)).run();
  notifyChange();
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export type DraftLine = {
  key: string;
  description: string;
  qtyMilli: number;
  unitPriceMinor: number;
};

export type DocumentDraft = {
  id?: string;
  kind: DocKind;
  status: DocStatus;
  clientId: string | null;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  clientTaxId: string;
  issueDate: string;
  dueDate: string | null;
  currency: string;
  discountType: DiscountType;
  discountValue: number;
  taxLabel: string;
  taxRateBp: number;
  notes: string;
  templateId: string;
  paymentMethod: string;
  paymentRef: string;
  /** Base units per 1 unit of `currency`, × 10^6. Ignored when currency is the base. */
  fxRateMicro: number;
  lines: DraftLine[];
};

export type DocumentWithLines = Document & { lines: LineItem[] };

export function emptyDraft(kind: DocKind, b: Business = getBusiness()): DocumentDraft {
  return {
    kind,
    status: kind === 'receipt' ? 'paid' : 'unpaid',
    clientId: null,
    clientName: '',
    clientPhone: '',
    clientEmail: '',
    clientAddress: '',
    clientTaxId: '',
    issueDate: isoDate(),
    dueDate: null,
    currency: b.currency,
    discountType: 'none',
    discountValue: 0,
    taxLabel: b.taxLabel,
    taxRateBp: b.taxRateBp,
    notes: '',
    templateId: b.templateId,
    paymentMethod: '',
    paymentRef: '',
    fxRateMicro: RATE_SCALE,
    lines: [{ key: newId(), description: '', qtyMilli: 1000, unitPriceMinor: 0 }],
  };
}

export function draftFromDocument(d: DocumentWithLines): DocumentDraft {
  return {
    id: d.id,
    kind: d.kind,
    status: d.status,
    clientId: d.clientId,
    clientName: d.clientName,
    clientPhone: d.clientPhone,
    clientEmail: d.clientEmail,
    clientAddress: d.clientAddress,
    clientTaxId: d.clientTaxId,
    issueDate: d.issueDate,
    dueDate: d.dueDate,
    currency: d.currency,
    discountType: d.discountType,
    discountValue: d.discountValue,
    taxLabel: d.taxLabel,
    taxRateBp: d.taxRateBp,
    notes: d.notes,
    templateId: d.templateId,
    paymentMethod: d.paymentMethod,
    paymentRef: d.paymentRef,
    fxRateMicro: d.fxRateMicro,
    lines: d.lines.map((l) => ({
      key: l.id,
      description: l.description,
      qtyMilli: l.qtyMilli,
      unitPriceMinor: l.unitPriceMinor,
    })),
  };
}

/** Lines worth keeping: anything with a description or a price. */
export function meaningfulLines(lines: DraftLine[]) {
  return lines.filter((l) => l.description.trim() !== '' || l.unitPriceMinor !== 0);
}

function formatNumber(prefix: string, n: number) {
  return `${prefix}${String(n).padStart(4, '0')}`;
}

/** Peek at the number a new document of this kind would get. */
export function nextNumber(kind: DocKind, b: Business = getBusiness()) {
  return kind === 'invoice' ? formatNumber(b.invoicePrefix, b.nextInvoiceNo) : formatNumber(b.receiptPrefix, b.nextReceiptNo);
}

/**
 * Create or update a document with its lines in one transaction.
 * New customers and new line items are remembered in the directories so the
 * next document is faster to fill in.
 */
export function saveDocument(draft: DocumentDraft): string {
  const lines = meaningfulLines(draft.lines);
  const totals = computeTotals({
    lines,
    discountType: draft.discountType,
    discountValue: draft.discountValue,
    taxRateBp: draft.taxRateBp,
  });
  const t = now();
  let id = draft.id;

  db.transaction((tx) => {
    const b = tx.select().from(business).where(eq(business.id, 1)).get() ?? getBusiness();

    // Remember the customer.
    let clientId = draft.clientId;
    const name = draft.clientName.trim();
    if (!clientId && name) {
      const existing = tx
        .select()
        .from(clients)
        .where(sql`lower(${clients.name}) = lower(${name})`)
        .get();
      if (existing) {
        clientId = existing.id;
      } else {
        clientId = newId();
        tx.insert(clients)
          .values({
            id: clientId,
            name,
            phone: draft.clientPhone.trim(),
            email: draft.clientEmail.trim(),
            address: draft.clientAddress.trim(),
            currency: draft.currency === b.currency ? '' : draft.currency,
            taxId: draft.clientTaxId.trim(),
            createdAt: t,
            updatedAt: t,
          })
          .run();
      }
    }

    // Remember line items (by name, per currency).
    for (const l of lines) {
      const itemName = l.description.trim();
      if (!itemName || l.unitPriceMinor <= 0) continue;
      const existing = tx
        .select()
        .from(savedItems)
        .where(and(sql`lower(${savedItems.name}) = lower(${itemName})`, eq(savedItems.currency, draft.currency)))
        .get();
      if (existing) {
        tx.update(savedItems)
          .set({ unitPriceMinor: l.unitPriceMinor, useCount: existing.useCount + 1, updatedAt: t })
          .where(eq(savedItems.id, existing.id))
          .run();
      } else {
        tx.insert(savedItems)
          .values({ id: newId(), name: itemName, unitPriceMinor: l.unitPriceMinor, currency: draft.currency, useCount: 1, createdAt: t, updatedAt: t })
          .run();
      }
    }

    const existingDoc = id ? tx.select().from(documents).where(eq(documents.id, id)).get() : undefined;

    // Numbering: a new document, or one whose kind changed, takes the next number.
    let number = existingDoc?.number;
    if (!existingDoc || existingDoc.kind !== draft.kind) {
      if (draft.kind === 'invoice') {
        number = formatNumber(b.invoicePrefix, b.nextInvoiceNo);
        tx.update(business).set({ nextInvoiceNo: b.nextInvoiceNo + 1 }).where(eq(business.id, 1)).run();
      } else {
        number = formatNumber(b.receiptPrefix, b.nextReceiptNo);
        tx.update(business).set({ nextReceiptNo: b.nextReceiptNo + 1 }).where(eq(business.id, 1)).run();
      }
    }

    const status: DocStatus = draft.kind === 'receipt' ? 'paid' : draft.status;
    const fxRateMicro = draft.currency === b.currency ? RATE_SCALE : draft.fxRateMicro;
    const values = {
      kind: draft.kind,
      number: number!,
      status,
      clientId,
      clientName: name,
      clientPhone: draft.clientPhone.trim(),
      clientEmail: draft.clientEmail.trim(),
      clientAddress: draft.clientAddress.trim(),
      issueDate: draft.issueDate,
      dueDate: draft.kind === 'invoice' ? draft.dueDate : null,
      currency: draft.currency,
      discountType: draft.discountType,
      discountValue: draft.discountValue,
      taxLabel: draft.taxLabel.trim() || 'Tax',
      taxRateBp: draft.taxRateBp,
      notes: draft.notes,
      templateId: draft.templateId,
      paymentMethod: draft.paymentMethod.trim(),
      paymentRef: draft.paymentRef.trim(),
      clientTaxId: draft.clientTaxId.trim(),
      baseCurrency: b.currency,
      fxRateMicro,
      baseTotalMinor: convertMinor(totals.total, draft.currency, b.currency, fxRateMicro),
      subtotalMinor: totals.subtotal,
      discountMinor: totals.discount,
      taxMinor: totals.tax,
      totalMinor: totals.total,
      paidAt: status === 'paid' ? (existingDoc?.paidAt ?? t) : null,
      updatedAt: t,
    };

    if (existingDoc) {
      tx.update(documents).set(values).where(eq(documents.id, existingDoc.id)).run();
      tx.delete(lineItems).where(eq(lineItems.documentId, existingDoc.id)).run();
    } else {
      id = newId();
      tx.insert(documents).values({ id, ...values, createdAt: t }).run();
    }

    lines.forEach((l, i) => {
      tx.insert(lineItems)
        .values({
          id: newId(),
          documentId: id!,
          position: i,
          description: l.description.trim(),
          qtyMilli: l.qtyMilli,
          unitPriceMinor: l.unitPriceMinor,
          amountMinor: totals.lineAmounts[i],
        })
        .run();
    });
  });

  notifyChange();
  return id!;
}

export function getDocument(id: string): DocumentWithLines | undefined {
  const doc = db.select().from(documents).where(eq(documents.id, id)).get();
  if (!doc) return undefined;
  const lines = db.select().from(lineItems).where(eq(lineItems.documentId, id)).orderBy(asc(lineItems.position)).all();
  return { ...doc, lines };
}

export type DocFilter = 'all' | 'unpaid' | 'paid' | 'overdue' | 'invoice' | 'receipt';

export function listDocuments(filter: DocFilter = 'all', search = '', limit = 500): Document[] {
  const conds = [];
  if (filter === 'unpaid' || filter === 'paid') conds.push(eq(documents.status, filter));
  if (filter === 'overdue') conds.push(eq(documents.status, 'unpaid'), isNotNull(documents.dueDate), lt(documents.dueDate, isoDate()));
  if (filter === 'invoice' || filter === 'receipt') conds.push(eq(documents.kind, filter));
  const q = search.trim();
  if (q) conds.push(or(like(documents.clientName, `%${q}%`), like(documents.number, `%${q}%`)));
  return db
    .select()
    .from(documents)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(documents.createdAt))
    .limit(limit)
    .all();
}

export function setPaid(id: string, paid: boolean) {
  db.update(documents)
    .set({ status: paid ? 'paid' : 'unpaid', paidAt: paid ? now() : null, updatedAt: now() })
    .where(and(eq(documents.id, id), eq(documents.kind, 'invoice')))
    .run();
  notifyChange();
}

export function setTemplate(id: string, templateId: string) {
  db.update(documents).set({ templateId, updatedAt: now() }).where(eq(documents.id, id)).run();
  notifyChange();
}

export function deleteDocument(id: string) {
  db.transaction((tx) => {
    tx.delete(lineItems).where(eq(lineItems.documentId, id)).run();
    tx.delete(documents).where(eq(documents.id, id)).run();
  });
  notifyChange();
}

/** New draft copied from an existing document, dated today. */
export function duplicateDraft(id: string): DocumentDraft | undefined {
  const d = getDocument(id);
  if (!d) return undefined;
  const draft = draftFromDocument(d);
  return {
    ...draft,
    id: undefined,
    status: d.kind === 'receipt' ? 'paid' : 'unpaid',
    issueDate: isoDate(),
    dueDate: null,
    lines: draft.lines.map((l) => ({ ...l, key: newId() })),
  };
}

// ---------------------------------------------------------------------------
// Multi-currency helpers
// ---------------------------------------------------------------------------

/** Starting rate for a billed currency against the base, as micro-units (or null if unknown). */
export function suggestedRateMicro(billed: string, base: string): number | null {
  const r = indicativeRate(billed, base);
  return r === null ? null : parseRate(String(Math.round(r * 1e6) / 1e6));
}

// ---------------------------------------------------------------------------
// Dashboard. Every sum is in the base currency (baseTotalMinor), so receipts
// billed in £, $ or € roll up next to naira.
// ---------------------------------------------------------------------------

export type DashboardStats = {
  baseCurrency: string;
  collectedMinor: number;
  collectedCount: number;
  /** Collected today, in base. */
  todayMinor: number;
  /** Distinct non-base currencies among this month's receipts. */
  foreignCurrencies: string[];
  outstandingMinor: number;
  outstandingCount: number;
  /** Distinct clients with an unpaid invoice. */
  outstandingClients: number;
  overdueCount: number;
  /** Oldest overdue invoice, for the banner. */
  firstOverdue: Document | null;
  totalDocs: number;
};

export function dashboardStats(monthStartMs: number): DashboardStats {
  const b = getBusiness();
  const todayStart = parseIsoDate(isoDate()).getTime();
  const paid = db
    .select({
      s: sql<number>`coalesce(sum(${documents.baseTotalMinor}), 0)`,
      c: sql<number>`count(*)`,
      today: sql<number>`coalesce(sum(case when ${documents.paidAt} >= ${todayStart} then ${documents.baseTotalMinor} else 0 end), 0)`,
    })
    .from(documents)
    .where(and(eq(documents.status, 'paid'), gte(documents.paidAt, monthStartMs)))
    .get();
  const foreign = db
    .selectDistinct({ c: documents.currency })
    .from(documents)
    .where(and(eq(documents.status, 'paid'), gte(documents.paidAt, monthStartMs), sql`${documents.currency} <> ${b.currency}`))
    .all()
    .map((r) => r.c);
  const unpaid = db
    .select({
      s: sql<number>`coalesce(sum(${documents.baseTotalMinor}), 0)`,
      c: sql<number>`count(*)`,
      clients: sql<number>`count(distinct coalesce(${documents.clientId}, lower(${documents.clientName})))`,
      overdue: sql<number>`coalesce(sum(case when ${documents.dueDate} is not null and ${documents.dueDate} < ${isoDate()} then 1 else 0 end), 0)`,
    })
    .from(documents)
    .where(eq(documents.status, 'unpaid'))
    .get();
  const firstOverdue =
    db
      .select()
      .from(documents)
      .where(and(eq(documents.status, 'unpaid'), sql`${documents.dueDate} is not null and ${documents.dueDate} < ${isoDate()}`))
      .orderBy(asc(documents.dueDate))
      .get() ?? null;
  const all = db.select({ c: sql<number>`count(*)` }).from(documents).get();
  return {
    baseCurrency: b.currency,
    collectedMinor: paid?.s ?? 0,
    collectedCount: paid?.c ?? 0,
    todayMinor: paid?.today ?? 0,
    foreignCurrencies: foreign,
    outstandingMinor: unpaid?.s ?? 0,
    outstandingCount: unpaid?.c ?? 0,
    outstandingClients: unpaid?.clients ?? 0,
    overdueCount: unpaid?.overdue ?? 0,
    firstOverdue,
    totalDocs: all?.c ?? 0,
  };
}

export type CurrencySplit = { currency: string; paidMinor: number; paidBaseMinor: number; unpaidMinor: number; unpaidBaseMinor: number };

/**
 * Money by billed currency: collected since the month began, and everything
 * still unpaid. Feeds the Home "Collected" currency pills and its % paid.
 */
export function moneyByCurrency(monthStartMs: number): CurrencySplit[] {
  const paid = db
    .select({ c: documents.currency, n: sql<number>`sum(${documents.totalMinor})`, b: sql<number>`sum(${documents.baseTotalMinor})` })
    .from(documents)
    .where(and(eq(documents.status, 'paid'), gte(documents.paidAt, monthStartMs)))
    .groupBy(documents.currency)
    .all();
  const unpaid = db
    .select({ c: documents.currency, n: sql<number>`sum(${documents.totalMinor})`, b: sql<number>`sum(${documents.baseTotalMinor})` })
    .from(documents)
    .where(eq(documents.status, 'unpaid'))
    .groupBy(documents.currency)
    .all();
  const out = new Map<string, CurrencySplit>();
  const row = (c: string) => out.get(c) ?? out.set(c, { currency: c, paidMinor: 0, paidBaseMinor: 0, unpaidMinor: 0, unpaidBaseMinor: 0 }).get(c)!;
  for (const r of paid) Object.assign(row(r.c), { paidMinor: r.n, paidBaseMinor: r.b });
  for (const r of unpaid) Object.assign(row(r.c), { unpaidMinor: r.n, unpaidBaseMinor: r.b });
  return [...out.values()];
}

export type RegularClient = { id: string; name: string; lastKind: DocKind };

/** Clients billed most often (then most recently), for one-tap repeat billing. */
export function regularClients(limit = 4): RegularClient[] {
  const rows = db
    .select({
      id: clients.id,
      name: clients.name,
      n: sql<number>`count(${documents.id})`,
      last: sql<number>`max(${documents.createdAt})`,
      lastKind: sql<DocKind>`(select d2.kind from documents d2 where d2.client_id = ${clients.id} order by d2.created_at desc limit 1)`,
    })
    .from(clients)
    .innerJoin(documents, eq(documents.clientId, clients.id))
    .groupBy(clients.id)
    .orderBy(desc(sql`count(${documents.id})`), desc(sql`max(${documents.createdAt})`))
    .limit(limit)
    .all();
  return rows.map((r) => ({ id: r.id, name: r.name, lastKind: r.lastKind ?? 'invoice' }));
}

export type ClientRow = Client & { docCount: number; owedMinor: number; owedCount: number; nextDue: string | null };

/** Client directory with base-currency amounts owed. */
export function clientDirectory(search = ''): ClientRow[] {
  const list = listClients(search);
  const stats = db
    .select({
      id: documents.clientId,
      n: sql<number>`count(*)`,
      owed: sql<number>`coalesce(sum(case when ${documents.status} = 'unpaid' then ${documents.baseTotalMinor} else 0 end), 0)`,
      owedN: sql<number>`coalesce(sum(case when ${documents.status} = 'unpaid' then 1 else 0 end), 0)`,
      nextDue: sql<string | null>`min(case when ${documents.status} = 'unpaid' then ${documents.dueDate} end)`,
    })
    .from(documents)
    .groupBy(documents.clientId)
    .all();
  const by = new Map(stats.map((r) => [r.id, r]));
  return list.map((c) => {
    const r = by.get(c.id);
    return { ...c, docCount: r?.n ?? 0, owedMinor: r?.owed ?? 0, owedCount: r?.owedN ?? 0, nextDue: r?.nextDue ?? null };
  });
}
