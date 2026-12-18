import { describe, expect, it } from '@jest/globals';

import {
  convertMinor,
  formatRate,
  parseRate,
  splitMoney,
  formatMoney,
  formatPercent,
  formatQuantity,
  lineAmount,
  moneyToInput,
  mulDivRound,
  parseMoney,
  parsePercent,
  parseQuantity,
  percentOf,
} from './money';
import { computeTotals } from './totals';
import { currencyForRegion } from './currencies';

describe('mulDivRound', () => {
  it('rounds half away from zero', () => {
    expect(mulDivRound(5, 1, 10)).toBe(1); // 0.5 -> 1
    expect(mulDivRound(4, 1, 10)).toBe(0);
    expect(mulDivRound(-5, 1, 10)).toBe(-1);
    expect(mulDivRound(15, 1, 10)).toBe(2);
  });
  it('is exact where floats are not', () => {
    // 0.1 + 0.2 style traps: 1.15 * 100 in floats is 114.99999999999999
    expect(lineAmount(1000, 115)).toBe(115);
    expect(percentOf(1005, 5000)).toBe(503); // 10.05 * 50% = 5.025 -> 5.03
  });
  it('handles very large products via BigInt', () => {
    expect(mulDivRound(9_000_000_000_000, 1000, 1000)).toBe(9_000_000_000_000);
  });
});

describe('parsing', () => {
  it('parses money into minor units', () => {
    expect(parseMoney('1,250.50', 'NGN')).toBe(125050);
    expect(parseMoney('₦ 3 000', 'NGN')).toBe(300000);
    expect(parseMoney('12.', 'USD')).toBe(1200);
    expect(parseMoney('.5', 'USD')).toBe(50);
    expect(parseMoney('0.07', 'USD')).toBe(7);
  });
  it('respects zero-decimal currencies', () => {
    expect(parseMoney('15000', 'UGX')).toBe(15000);
    expect(parseMoney('150.5', 'UGX')).toBeNull();
  });
  it('rejects junk and over-precision', () => {
    expect(parseMoney('', 'USD')).toBeNull();
    expect(parseMoney('abc', 'USD')).toBeNull();
    expect(parseMoney('1.234', 'USD')).toBeNull();
    expect(parseMoney('1.2.3', 'USD')).toBeNull();
  });
  it('parses quantities and percents', () => {
    expect(parseQuantity('1.5')).toBe(1500);
    expect(parseQuantity('2')).toBe(2000);
    expect(parseQuantity('0.125')).toBe(125);
    expect(parsePercent('7.5')).toBe(750);
    expect(parsePercent('10')).toBe(1000);
  });
});

describe('formatting', () => {
  it('formats with symbols and grouping', () => {
    expect(formatMoney(125050, 'NGN')).toBe('₦1,250.50');
    expect(formatMoney(5, 'USD')).toBe('$0.05');
    expect(formatMoney(-125050, 'GHS')).toBe('-GH₵1,250.50');
    expect(formatMoney(1500000, 'UGX')).toBe('USh 1,500,000');
    expect(formatMoney(2500, 'XOF')).toBe('2,500 CFA');
  });
  it('round-trips through input strings', () => {
    expect(moneyToInput(125050, 'NGN')).toBe('1250.5');
    expect(parseMoney(moneyToInput(125050, 'NGN'), 'NGN')).toBe(125050);
    expect(formatQuantity(1500)).toBe('1.5');
    expect(formatPercent(750)).toBe('7.5');
  });
});

describe('computeTotals', () => {
  it('computes subtotal, discount, tax and total', () => {
    const t = computeTotals({
      lines: [
        { qtyMilli: 2000, unitPriceMinor: 150000 }, // 2 × 1,500.00
        { qtyMilli: 1500, unitPriceMinor: 33333 }, // 1.5 × 333.33 = 499.995 -> 500.00
      ],
      discountType: 'percent',
      discountValue: 1000, // 10%
      taxRateBp: 750, // 7.5% VAT
    });
    expect(t.lineAmounts).toEqual([300000, 50000]);
    expect(t.subtotal).toBe(350000);
    expect(t.discount).toBe(35000);
    expect(t.taxable).toBe(315000);
    expect(t.tax).toBe(23625);
    expect(t.total).toBe(338625);
  });
  it('never discounts below zero', () => {
    const t = computeTotals({
      lines: [{ qtyMilli: 1000, unitPriceMinor: 1000 }],
      discountType: 'amount',
      discountValue: 5000,
      taxRateBp: 0,
    });
    expect(t.discount).toBe(1000);
    expect(t.total).toBe(0);
  });
  it('is fine with no lines', () => {
    const t = computeTotals({ lines: [], discountType: 'none', discountValue: 0, taxRateBp: 750 });
    expect(t.total).toBe(0);
  });
});

describe('currencyForRegion', () => {
  it('maps regions to currencies', () => {
    expect(currencyForRegion('NG')).toBe('NGN');
    expect(currencyForRegion('gh')).toBe('GHS');
    expect(currencyForRegion('SN')).toBe('XOF');
    expect(currencyForRegion(null)).toBe('USD');
    expect(currencyForRegion('ZZ', 'EUR')).toBe('EUR');
  });
});

describe('multi-currency', () => {
  it('converts GBP to NGN at 2000', () => {
    expect(convertMinor(15000, 'GBP', 'NGN', parseRate('2000')!)).toBe(30000000); // £150.00 -> ₦300,000.00
  });
  it('handles different minor digits (USD -> JPY)', () => {
    expect(convertMinor(1999, 'USD', 'JPY', parseRate('150.5')!)).toBe(3008); // $19.99 -> ¥3,008
  });
  it('same currency is identity', () => {
    expect(convertMinor(123, 'NGN', 'NGN', 5)).toBe(123);
  });
  it('rounds half away from zero', () => {
    expect(convertMinor(1, 'USD', 'NGN', parseRate('0.5')!)).toBe(1); // 0.5 kobo -> 1
  });
  it('rates parse and format', () => {
    expect(parseRate('1,650.25')).toBe(1650250000);
    expect(parseRate('0')).toBeNull();
    expect(formatRate(1650250000)).toBe('1,650.25');
  });
  it('splits minor digits for muted decimals', () => {
    expect(splitMoney(4498875, 'NGN')).toEqual({ main: '₦44,988', minor: '.75' });
    expect(splitMoney(300, 'JPY')).toEqual({ main: '¥300', minor: '' });
  });
});
