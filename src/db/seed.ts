import { eq } from 'drizzle-orm';

import { addDays, isoDate, parseIsoDate } from '@/lib/dates';
import { parseRate, RATE_SCALE } from '@/lib/money';
import { db, newId, notifyChange } from './client';
import { saveClient, saveDocument, updateBusiness, type DocumentDraft } from './repo';
import { documents } from './schema';
import { SAMPLE_LOGO } from './seedLogo';

/**
 * Sample data matching the design's content bible: Ade Fabrics & Tailoring in
 * Lagos, naira base, with clients billed in £, $ and €. Dates are relative to
 * today so the dashboard always looks alive. Used by the "Load sample data"
 * row in Settings (development builds only).
 */
export function seedDemo() {
  const today = isoDate();
  const day = (offset: number) => addDays(today, offset);
  const at = (offset: number, hh: number, mm = 0) => {
    const d = parseIsoDate(day(offset));
    d.setHours(hh, mm, 0, 0);
    return d.getTime();
  };

  updateBusiness({
    name: 'Ade Fabrics & Tailoring',
    logoDataUri: SAMPLE_LOGO,
    phone: '+234 803 555 0142',
    address: 'Lekki, Lagos',
    taxId: 'TIN 12345678-0001',
    currency: 'NGN',
    taxLabel: 'VAT',
    taxRateBp: 750,
    bankName: 'GTBank',
    accountNumber: '0123456789',
    accountName: 'Ade Fabrics & Tailoring',
    payoutKind: 'bank',
    iban: 'BE71 9671 0832 4469',
    swift: 'TRWIBEB1XXX',
    payLink: 'paystack.com/pay/adefabrics',
    payLinkProvider: 'Paystack',
    signatureName: 'A. Olumide',
    templateId: 'forest',
  });

  const c = {
    bisi: saveClient({ name: 'Mrs. Bisi Adeyemi', phone: '+234 803 555 0199', email: '', address: 'Ikoyi, Lagos', taxId: 'TIN 20945117-0001' }),
    kola: saveClient({ name: 'Kola Stores Ltd', phone: '+234 802 111 2345', email: '', address: 'Yaba, Lagos', taxId: 'TIN 18234411-0001' }),
    amaka: saveClient({ name: 'Amaka Obi', phone: '+234 806 222 7788', email: '', address: '' }),
    tunde: saveClient({ name: 'Tunde & Sons', phone: '+234 805 333 9911', email: '', address: '' }),
    grace: saveClient({ name: 'Grace Event Hall', phone: '+234 809 444 1200', email: '', address: '' }),
    ngozi: saveClient({ name: 'Ngozi Eze', phone: '+44 7700 900 123', email: '', address: 'London, United Kingdom', currency: 'GBP' }),
    harlem: saveClient({ name: 'Harlem Bridal Co.', phone: '+1 212 555 0148', email: '', address: 'New York, United States', currency: 'USD', taxId: 'EIN 84-2917365' }),
    maison: saveClient({ name: 'Maison Adaeze SARL', phone: '+32 2 555 01 10', email: '', address: 'Brussels, Belgium', currency: 'EUR', taxId: 'VAT BE0712.345.678' }),
    chidi: saveClient({ name: 'Chidi Okafor', phone: '+234 807 555 6600', email: '', address: '' }),
  };

  type Seed = Partial<Omit<DocumentDraft, 'lines'>> & { clientKey: keyof typeof c; lines: [string, number, number][]; paidAt?: number; createdOffset: number };
  const N = (naira: number) => Math.round(naira * 100);

  const seeds: Seed[] = [
    // Collected this month (base NGN). Daily: 182,000 · 96,500 · 241,300 · 318,200 · 326,500 · 0 · 120,000
    { kind: 'receipt', clientKey: 'chidi', lines: [['Senator suit, 2 pieces', 1000, N(182000)]], paidAt: at(-6, 11), createdOffset: -6, taxRateBp: 0, taxLabel: '' },
    { kind: 'receipt', clientKey: 'grace', lines: [['Table linen, 40 pieces', 1000, N(96500)]], paidAt: at(-5, 15), createdOffset: -5, taxRateBp: 0, taxLabel: '' },
    { kind: 'receipt', clientKey: 'kola', lines: [['Uniform fabric, 30 yards', 1000, N(1300)]], paidAt: at(-4, 9), createdOffset: -4, taxRateBp: 0, taxLabel: '' },
    {
      kind: 'receipt', clientKey: 'harlem', currency: 'USD', fxRateMicro: parseRate('1500')!, paymentMethod: 'Stripe · Visa •••• 4242', paymentRef: 'PI-3QKZ8NLX',
      lines: [['Aso-oke headwrap set', 2000, 4500], ['Bespoke agbada', 1000, 7000]], paidAt: at(-4, 18, 5), createdOffset: -4, taxRateBp: 0, taxLabel: 'Sales tax 0% · Export',
    },
    { kind: 'receipt', clientKey: 'tunde', lines: [['Kaftan set, 3 pieces', 1000, N(318200)]], paidAt: at(-3, 13), createdOffset: -3, taxRateBp: 0, taxLabel: '' },
    { kind: 'receipt', clientKey: 'bisi', lines: [['Iro and buba, beaded', 1000, N(26500)]], paidAt: at(-2, 10), createdOffset: -2, taxRateBp: 0, taxLabel: '' },
    {
      kind: 'receipt', clientKey: 'ngozi', currency: 'GBP', fxRateMicro: parseRate('2000')!, paymentMethod: 'Wise transfer', paymentRef: 'WISE-4471-0923',
      lines: [['Bridal fitting', 1000, 15000]], paidAt: at(-2, 16), createdOffset: -2, taxRateBp: 0, taxLabel: 'VAT 0% · Export',
    },
    { kind: 'receipt', clientKey: 'kola', paymentMethod: 'GTBank transfer', paymentRef: 'TRF-88214', lines: [['Staff uniforms, 12 sets', 1000, N(120000)]], paidAt: at(0, 10, 42), createdOffset: 0, taxRateBp: 0, taxLabel: '' },

    // Unpaid NGN ₦186,400
    {
      kind: 'invoice', clientKey: 'bisi', dueDate: day(7), discountType: 'percent', discountValue: 1000,
      lines: [['Ankara fabric, 6 yards', 2000, N(12500)], ['Agbada tailoring', 1000, N(18000)], ['Embroidery & buttons', 1000, N(3500)]], createdOffset: 0,
    },
    { kind: 'invoice', clientKey: 'tunde', dueDate: day(4), lines: [['Wedding party fabrics', 1000, N(57953.49)]], createdOffset: -5 },
    { kind: 'invoice', clientKey: 'grace', dueDate: day(5), lines: [['Hall drapes, 20 panels', 1000, N(56382.56)]], createdOffset: -6 },
    { kind: 'invoice', clientKey: 'amaka', dueDate: day(-2), lines: [['Dress alteration', 1000, N(17209.30)]], createdOffset: -9 },

  ];

  for (const s of seeds) {
    const cid = c[s.clientKey];
    const draft: DocumentDraft = {
      kind: s.kind ?? 'invoice',
      status: s.kind === 'receipt' ? 'paid' : 'unpaid',
      clientId: cid,
      clientName: '',
      clientPhone: '',
      clientEmail: '',
      clientAddress: '',
      clientTaxId: '',
      issueDate: day(s.createdOffset),
      dueDate: s.dueDate ?? null,
      currency: s.currency ?? 'NGN',
      discountType: s.discountType ?? 'none',
      discountValue: s.discountValue ?? 0,
      taxLabel: s.taxLabel ?? 'VAT',
      taxRateBp: s.taxRateBp ?? 750,
      notes: '',
      templateId: 'forest',
      paymentMethod: s.paymentMethod ?? '',
      paymentRef: s.paymentRef ?? '',
      fxRateMicro: s.fxRateMicro ?? RATE_SCALE,
      lines: s.lines.map(([description, qtyMilli, unitPriceMinor]) => ({ key: newId(), description, qtyMilli, unitPriceMinor })),
    };
    // Snapshot the client like the builder does.
    const row = db.query.clients.findFirst({ where: (t, { eq: e }) => e(t.id, cid) }).sync();
    if (row) Object.assign(draft, { clientName: row.name, clientPhone: row.phone, clientAddress: row.address, clientTaxId: row.taxId });
    const id = saveDocument(draft);
    const created = parseIsoDate(day(s.createdOffset)).getTime() + 9 * 3600_000;
    db.update(documents)
      .set({ createdAt: s.paidAt ?? created, paidAt: s.paidAt ?? null })
      .where(eq(documents.id, id))
      .run();
  }
  notifyChange();
}
