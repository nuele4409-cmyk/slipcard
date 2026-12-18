import type { Business, Document, LineItem } from '@/db/schema';
import { daysUntil, formatDate } from '@/lib/dates';
import { formatMoney, formatPercent, formatQuantity, type Minor } from '@/lib/money';
import { getTemplate, isTemplateFree, type ReceiptTemplate } from '@/templates';
import { initials } from '@/theme/tokens';

/**
 * Everything a document renderer needs, already worded and formatted.
 * The React Native card (PNG) and the HTML page (PDF) both render this, so
 * the two exports can never drift apart.
 */
export type DocView = {
  kind: 'invoice' | 'receipt';
  title: string;
  number: string;
  template: ReceiptTemplate;
  status: { text: string; tone: 'paid' | 'unpaid' | 'overdue' };
  merchant: { name: string; contact: string; taxId: string; logoDataUri: string | null; initials: string };
  client: { label: string; name: string; lines: string[] };
  dates: { label: string; value: string; detail: string };
  lines: { description: string; note: string; qty: string; amount: Minor }[];
  subtotals: { label: string; amount: Minor; sign?: '−' }[];
  currency: string;
  total: { label: string; amount: Minor };
  payment: { label: string; rows: { key: string; value: string }[] };
  paid: boolean;
  signature: string | null;
  /** Short integrity code printed beside VERIFIED on receipts. */
  verification: string | null;
  madeWith: boolean;
};

function time(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** FNV-1a over the document's identity → "7F3A · 9C21". Stable for the same document. */
export function verificationCode(d: Pick<Document, 'id' | 'number' | 'totalMinor' | 'currency'>) {
  let h = 0x811c9dc5;
  const s = `${d.id}|${d.number}|${d.totalMinor}|${d.currency}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const hex = h.toString(16).toUpperCase().padStart(8, '0');
  return `${hex.slice(0, 4)} · ${hex.slice(4)}`;
}

export function statusFor(d: Pick<Document, 'kind' | 'status' | 'dueDate' | 'paidAt' | 'issueDate'>): DocView['status'] {
  if (d.status === 'paid') {
    const when = d.paidAt ? formatDate(new Date(d.paidAt).toISOString().slice(0, 10)) : formatDate(d.issueDate);
    return { text: `Paid in full · ${when}`, tone: 'paid' };
  }
  if (!d.dueDate) return { text: 'Unpaid', tone: 'unpaid' };
  const n = daysUntil(d.dueDate);
  if (n < 0) return { text: `Overdue ${-n} ${-n === 1 ? 'day' : 'days'} · ${formatDate(d.dueDate)}`, tone: 'overdue' };
  if (n === 0) return { text: `Due today · ${formatDate(d.dueDate)}`, tone: 'unpaid' };
  return { text: `Due in ${n} ${n === 1 ? 'day' : 'days'} · ${formatDate(d.dueDate)}`, tone: 'unpaid' };
}

function paymentRows(d: Document, b: Business): DocView['payment'] {
  if (d.kind === 'receipt' || d.status === 'paid') {
    const via = /stripe|paystack|paypal|wise|flutterwave/i.exec(d.paymentMethod)?.[0];
    const method = d.paymentMethod.replace(/^(stripe|paystack|paypal|wise|flutterwave)\s*·\s*/i, '') || 'Bank transfer';
    return {
      label: via ? `Paid via ${via[0].toUpperCase()}${via.slice(1).toLowerCase()}` : 'Payment',
      rows: [
        { key: 'Method', value: method },
        { key: 'Reference', value: d.paymentRef || d.number },
        { key: 'Settled', value: d.paidAt ? `${formatDate(new Date(d.paidAt).toISOString().slice(0, 10))}, ${time(d.paidAt)}` : formatDate(d.issueDate) },
      ],
    };
  }
  if (b.payoutKind === 'iban' && b.iban) {
    return {
      label: 'Pay to',
      rows: [
        { key: 'Bank', value: b.bankName || '—' },
        { key: 'IBAN', value: b.iban.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim() },
        { key: 'SWIFT / BIC', value: b.swift || '—' },
      ],
    };
  }
  if (b.payoutKind === 'link' && b.payLink) {
    return {
      label: 'Pay to',
      rows: [
        { key: 'Pay online', value: b.payLink.replace(/^https?:\/\//, '') },
        { key: 'Accepts', value: b.payLinkProvider ? `${b.payLinkProvider} · card · transfer` : 'Card · bank transfer' },
        { key: 'Reference', value: d.number },
      ],
    };
  }
  if (!b.bankName && !b.accountNumber) return { label: 'Pay to', rows: [] };
  return {
    label: 'Pay to',
    rows: b.bankCode
      ? [
          { key: 'Bank', value: b.bankName },
          { key: 'Sort code', value: b.bankCode },
          { key: 'Account no.', value: b.accountNumber },
        ]
      : [
          { key: 'Bank', value: b.bankName },
          { key: 'Account no.', value: b.accountNumber },
          { key: 'Account name', value: b.accountName || b.name },
        ],
  };
}

export function buildDocView(d: Document & { lines: LineItem[] }, b: Business, opts: { pro: boolean; templateId?: string }): DocView {
  // Pro unlocks the logo, the signature, the VERIFIED mark and the two Pro themes.
  const wanted = opts.templateId ?? d.templateId;
  const template = getTemplate(opts.pro || isTemplateFree(wanted) ? wanted : 'forest');
  const paid = d.status === 'paid';
  const status = statusFor(d);
  const contact = [b.address, b.phone].filter(Boolean).join(' · ');

  const clientLines = [d.clientPhone || d.clientEmail, d.clientAddress, d.clientTaxId].filter(Boolean);

  const subtotals: DocView['subtotals'] = [{ label: 'Subtotal', amount: d.subtotalMinor }];
  if (d.discountMinor > 0) {
    subtotals.push({
      label: d.discountType === 'percent' ? `Discount (${formatPercent(d.discountValue)}%)` : 'Discount',
      amount: d.discountMinor,
      sign: '−',
    });
  }
  if (d.taxRateBp > 0 || d.taxLabel.trim()) {
    subtotals.push({ label: d.taxRateBp > 0 ? `${d.taxLabel} (${formatPercent(d.taxRateBp)}%)` : d.taxLabel, amount: d.taxMinor });
  }

  return {
    kind: d.kind,
    title: d.kind === 'invoice' ? 'Invoice' : 'Receipt',
    number: d.number,
    template,
    status,
    merchant: { name: b.name || 'Your business', contact, taxId: b.taxId, logoDataUri: opts.pro ? b.logoDataUri : null, initials: initials(b.name || 'Your business') },
    client: { label: 'Billed to', name: d.clientName || 'Customer', lines: clientLines.slice(0, 2) },
    dates: paid
      ? { label: 'Paid', value: formatDate(d.issueDate), detail: d.kind === 'receipt' ? `Settled by ${/card|visa|master/i.test(d.paymentMethod) ? 'card' : 'transfer'}` : '' }
      : { label: 'Issued', value: formatDate(d.issueDate), detail: d.dueDate ? `Due ${formatDate(d.dueDate)}` : '' },
    lines: d.lines.map((l) => ({
      description: l.description,
      note: l.qtyMilli !== 1000 ? `${formatMoney(l.unitPriceMinor, d.currency)} each` : '',
      qty: formatQuantity(l.qtyMilli),
      amount: l.amountMinor,
    })),
    subtotals,
    currency: d.currency,
    total: { label: paid ? 'Total paid' : 'Total due', amount: d.totalMinor },
    payment: paymentRows(d, b),
    paid,
    signature: opts.pro ? b.signatureName.trim() || null : null,
    verification: opts.pro && d.kind === 'receipt' ? verificationCode(d) : null,
    madeWith: !opts.pro,
  };
}
