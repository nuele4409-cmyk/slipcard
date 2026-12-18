import type { Business, Document, LineItem } from '@/db/schema';
import { addDays, isoDate } from '@/lib/dates';
import { buildDocView, type DocView } from './model';

/**
 * A believable sample document for Welcome and the Paywall, so those screens
 * show the real artifact before the owner has made one.
 */
export function sampleDocView(opts: { templateId: string; kind?: 'invoice' | 'receipt'; business?: Business | null }): DocView {
  const kind = opts.kind ?? 'receipt';
  const today = isoDate();
  const t = Date.now();
  const lines: LineItem[] = [
    { id: 'l1', documentId: 's', position: 0, description: 'Ankara fabric, 6 yards', qtyMilli: 2000, unitPriceMinor: 1250000, amountMinor: 2500000 },
    { id: 'l2', documentId: 's', position: 1, description: 'Agbada tailoring', qtyMilli: 1000, unitPriceMinor: 1800000, amountMinor: 1800000 },
    { id: 'l3', documentId: 's', position: 2, description: 'Embroidery & buttons', qtyMilli: 1000, unitPriceMinor: 350000, amountMinor: 350000 },
  ];
  const doc: Document & { lines: LineItem[] } = {
    id: 'sample',
    kind,
    number: kind === 'invoice' ? 'INV-0012' : 'RCT-0032',
    status: kind === 'receipt' ? 'paid' : 'unpaid',
    clientId: null,
    clientName: 'Mrs. Bisi Adeyemi',
    clientPhone: '+234 803 555 0199',
    clientEmail: '',
    clientAddress: '',
    clientTaxId: 'TIN 20945117-0001',
    issueDate: today,
    dueDate: kind === 'invoice' ? addDays(today, 7) : null,
    currency: 'NGN',
    discountType: 'percent',
    discountValue: 1000,
    taxLabel: 'VAT',
    taxRateBp: 750,
    notes: '',
    templateId: opts.templateId,
    paymentMethod: 'GTBank transfer',
    paymentRef: 'TRF-88214',
    subtotalMinor: 4650000,
    discountMinor: 465000,
    taxMinor: 313875,
    totalMinor: 4498875,
    paidAt: kind === 'receipt' ? t : null,
    createdAt: t,
    updatedAt: t,
    baseCurrency: 'NGN',
    fxRateMicro: 1_000_000,
    baseTotalMinor: 4498875,
    lines,
  };
  const b: Business = {
    id: 1,
    name: 'Ade Fabrics & Tailoring',
    phone: '+234 803 555 0142',
    email: '',
    address: 'Lekki, Lagos',
    logoDataUri: null,
    bankName: 'GTBank',
    accountName: 'Ade Fabrics & Tailoring',
    accountNumber: '0123456789',
    paymentNote: '',
    currency: 'NGN',
    taxLabel: 'VAT',
    taxRateBp: 750,
    invoicePrefix: 'INV-',
    receiptPrefix: 'RCT-',
    nextInvoiceNo: 13,
    nextReceiptNo: 33,
    templateId: opts.templateId,
    updatedAt: t,
    taxId: 'TIN 12345678-0001',
    payoutKind: 'bank',
    bankCode: '',
    iban: '',
    swift: '',
    payLink: '',
    payLinkProvider: '',
    signatureName: 'A. Olumide',
  };
  return buildDocView(doc, opts.business?.name ? { ...b, ...opts.business, signatureName: opts.business.signatureName || 'A. Olumide' } : b, { pro: true, templateId: opts.templateId });
}
