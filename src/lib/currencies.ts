export type CurrencyInfo = {
  code: string;
  name: string;
  symbol: string;
  /** Number of minor-unit digits (2 for kobo/cents, 0 for currencies without them). */
  digits: number;
  /** Put the symbol after the number ("100 CFA"). */
  symbolAfter?: boolean;
  /** ISO 3166 regions where this is the everyday currency, for picking a default. */
  regions?: string[];
};

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'NGN', name: 'Nigerian naira', symbol: '₦', digits: 2, regions: ['NG'] },
  { code: 'GHS', name: 'Ghanaian cedi', symbol: 'GH₵', digits: 2, regions: ['GH'] },
  { code: 'KES', name: 'Kenyan shilling', symbol: 'KSh ', digits: 2, regions: ['KE'] },
  { code: 'ZAR', name: 'South African rand', symbol: 'R', digits: 2, regions: ['ZA', 'LS', 'NA'] },
  { code: 'UGX', name: 'Ugandan shilling', symbol: 'USh ', digits: 0, regions: ['UG'] },
  { code: 'TZS', name: 'Tanzanian shilling', symbol: 'TSh ', digits: 2, regions: ['TZ'] },
  { code: 'RWF', name: 'Rwandan franc', symbol: 'FRw ', digits: 0, regions: ['RW'] },
  { code: 'XOF', name: 'West African CFA franc', symbol: 'CFA', digits: 0, symbolAfter: true, regions: ['SN', 'CI', 'BJ', 'BF', 'ML', 'NE', 'TG', 'GW'] },
  { code: 'XAF', name: 'Central African CFA franc', symbol: 'FCFA', digits: 0, symbolAfter: true, regions: ['CM', 'GA', 'CG', 'TD', 'CF', 'GQ'] },
  { code: 'EGP', name: 'Egyptian pound', symbol: 'E£', digits: 2, regions: ['EG'] },
  { code: 'MAD', name: 'Moroccan dirham', symbol: 'MAD', digits: 2, symbolAfter: true, regions: ['MA'] },
  { code: 'ETB', name: 'Ethiopian birr', symbol: 'Br ', digits: 2, regions: ['ET'] },
  { code: 'USD', name: 'US dollar', symbol: '$', digits: 2, regions: ['US', 'EC', 'SV', 'PA', 'LR', 'ZW'] },
  { code: 'EUR', name: 'Euro', symbol: '€', digits: 2, regions: ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'PT', 'IE', 'AT', 'FI', 'GR'] },
  { code: 'GBP', name: 'British pound', symbol: '£', digits: 2, regions: ['GB'] },
  { code: 'CAD', name: 'Canadian dollar', symbol: 'C$', digits: 2, regions: ['CA'] },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', digits: 2, regions: ['AU'] },
  { code: 'INR', name: 'Indian rupee', symbol: '₹', digits: 2, regions: ['IN'] },
  { code: 'PKR', name: 'Pakistani rupee', symbol: 'Rs ', digits: 2, regions: ['PK'] },
  { code: 'BDT', name: 'Bangladeshi taka', symbol: '৳', digits: 2, regions: ['BD'] },
  { code: 'PHP', name: 'Philippine peso', symbol: '₱', digits: 2, regions: ['PH'] },
  { code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp ', digits: 2, regions: ['ID'] },
  { code: 'BRL', name: 'Brazilian real', symbol: 'R$', digits: 2, regions: ['BR'] },
  { code: 'MXN', name: 'Mexican peso', symbol: 'MX$', digits: 2, regions: ['MX'] },
  { code: 'AED', name: 'UAE dirham', symbol: 'AED ', digits: 2, regions: ['AE'] },
  { code: 'SAR', name: 'Saudi riyal', symbol: 'SAR ', digits: 2, regions: ['SA'] },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', digits: 0, regions: ['JP'] },
];

const BY_CODE = new Map(CURRENCIES.map((c) => [c.code, c]));

export function currencyInfo(code: string): CurrencyInfo {
  return BY_CODE.get(code) ?? { code, name: code, symbol: code + ' ', digits: 2 };
}

/** Pick a sensible default currency from a region code such as "NG". */
export function currencyForRegion(region: string | null | undefined, fallback = 'USD'): string {
  if (!region) return fallback;
  const up = region.toUpperCase();
  return CURRENCIES.find((c) => c.regions?.includes(up))?.code ?? fallback;
}

/** The currencies offered as one-tap chips in the builder, in order. */
export const FEATURED_CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'CAD', 'AED'] as const;

/**
 * Indicative starting rates (units of the base per 1 unit of the billed
 * currency) used only to prefill the rate field. The owner confirms the rate
 * on the day; the confirmed rate is stored on the document.
 */
const INDICATIVE_NGN: Record<string, number> = { USD: 1500, GBP: 2000, EUR: 1650, CAD: 1100, AED: 410 };

export function indicativeRate(billed: string, base: string): number | null {
  if (billed === base) return 1;
  if (base === 'NGN' && INDICATIVE_NGN[billed]) return INDICATIVE_NGN[billed];
  if (billed === 'NGN' && INDICATIVE_NGN[base]) return 1 / INDICATIVE_NGN[base];
  return null;
}
