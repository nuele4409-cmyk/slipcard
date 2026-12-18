import { BP_SCALE, lineAmount, percentOf, sum, type Minor } from './money';

export type DiscountType = 'none' | 'percent' | 'amount';

export type LineInput = {
  qtyMilli: number;
  unitPriceMinor: Minor;
};

export type TotalsInput = {
  lines: LineInput[];
  discountType: DiscountType;
  /** bp when percent, minor units when amount. */
  discountValue: number;
  /** Tax rate in bp, applied after the discount. */
  taxRateBp: number;
};

export type Totals = {
  lineAmounts: Minor[];
  subtotal: Minor;
  discount: Minor;
  taxable: Minor;
  tax: Minor;
  total: Minor;
};

/**
 * Document totals, all in integer minor units.
 *   subtotal = Σ round(qty × price)
 *   discount = percent of subtotal, or a fixed amount, never more than subtotal
 *   tax      = round(rate × (subtotal − discount))
 *   total    = subtotal − discount + tax
 */
export function computeTotals(input: TotalsInput): Totals {
  const lineAmounts = input.lines.map((l) => lineAmount(l.qtyMilli, l.unitPriceMinor));
  const subtotal = sum(lineAmounts);

  let discount = 0;
  if (input.discountType === 'percent') {
    const rate = Math.min(Math.max(input.discountValue, 0), BP_SCALE);
    discount = percentOf(subtotal, rate);
  } else if (input.discountType === 'amount') {
    discount = Math.max(input.discountValue, 0);
  }
  discount = Math.min(discount, Math.max(subtotal, 0));

  const taxable = subtotal - discount;
  const tax = input.taxRateBp > 0 ? percentOf(taxable, input.taxRateBp) : 0;
  const total = sum([taxable, tax]);

  return { lineAmounts, subtotal, discount, taxable, tax, total };
}
