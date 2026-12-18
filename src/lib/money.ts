/**
 * Exact money math.
 *
 * Every amount in the app is an integer count of minor units (kobo, cents,
 * pesewas...). Rates are integer basis points (1% = 100 bp). Quantities are
 * integer thousandths ("milli") so 1.5 kg is stored as 1500.
 *
 * Nothing here ever touches a float: multiplication and rounding go through
 * BigInt, and parsing works on the typed string digit by digit.
 */

import { currencyInfo } from './currencies';

export type Minor = number;

export const QTY_SCALE = 1000; // quantity is stored ×1000
export const BP_SCALE = 10000; // 100% = 10000 bp

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function toSafeNumber(v: bigint): number {
  if (v > MAX_SAFE || v < -MAX_SAFE) throw new RangeError('Amount is too large');
  return Number(v);
}

function assertInt(n: number, label: string) {
  if (!Number.isSafeInteger(n)) throw new TypeError(`${label} must be a safe integer, got ${n}`);
}

/** round(a * b / d), half away from zero, in exact integer arithmetic. */
export function mulDivRound(a: number, b: number, d: number): number {
  assertInt(a, 'a');
  assertInt(b, 'b');
  assertInt(d, 'd');
  if (d === 0) throw new RangeError('Division by zero');
  const num = BigInt(a) * BigInt(b);
  const den = BigInt(d);
  const neg = num < 0n !== den < 0n;
  const absNum = num < 0n ? -num : num;
  const absDen = den < 0n ? -den : den;
  let q = absNum / absDen;
  const r = absNum % absDen;
  if (r * 2n >= absDen) q += 1n;
  return toSafeNumber(neg ? -q : q);
}

/** Line amount for a quantity (in thousandths) at a unit price (minor units). */
export function lineAmount(qtyMilli: number, unitPriceMinor: Minor): Minor {
  return mulDivRound(qtyMilli, unitPriceMinor, QTY_SCALE);
}

/** Percentage of an amount, rate in basis points. */
export function percentOf(amount: Minor, rateBp: number): Minor {
  return mulDivRound(amount, rateBp, BP_SCALE);
}

export function sum(values: Minor[]): Minor {
  let total = 0n;
  for (const v of values) {
    assertInt(v, 'value');
    total += BigInt(v);
  }
  return toSafeNumber(total);
}

// ---------------------------------------------------------------------------
// Parsing user input
// ---------------------------------------------------------------------------

/**
 * Parse a decimal string ("1,250.5", "₦ 3 000", "12.") into an integer scaled
 * by 10^digits. Returns null when the text is not a number or has more
 * decimal places than allowed. Grouping characters (commas, spaces,
 * apostrophes, underscores) and currency symbols are ignored.
 */
export function parseScaled(text: string, digits: number): number | null {
  const cleaned = text.replace(/[\s,'_]/g, '').replace(/[^\d.-]/g, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(cleaned);
  if (!m) return null;
  const [, sign, whole = '', frac = ''] = m;
  if (whole === '' && frac === '') return null;
  if (frac.length > digits) return null;
  const padded = (whole || '0') + frac.padEnd(digits, '0');
  const v = BigInt(padded) * (sign === '-' ? -1n : 1n);
  if (v > MAX_SAFE || v < -MAX_SAFE) return null;
  return Number(v);
}

/** "1,250.50" in NGN -> 125050 (kobo). */
export function parseMoney(text: string, currency: string): Minor | null {
  return parseScaled(text, currencyInfo(currency).digits);
}

/** "1.5" -> 1500 thousandths. Quantities allow up to 3 decimal places. */
export function parseQuantity(text: string): number | null {
  return parseScaled(text, 3);
}

/** "7.5" (%) -> 750 bp. Rates allow up to 2 decimal places. */
export function parsePercent(text: string): number | null {
  return parseScaled(text, 2);
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Format an integer scaled by 10^digits as a plain decimal string. */
export function formatScaled(value: number, digits: number, opts: { trimZeros?: boolean; group?: boolean } = {}): string {
  assertInt(value, 'value');
  const neg = value < 0;
  const s = Math.abs(value).toString().padStart(digits + 1, '0');
  const whole = digits > 0 ? s.slice(0, -digits) : s;
  let frac = digits > 0 ? s.slice(-digits) : '';
  if (opts.trimZeros) frac = frac.replace(/0+$/, '');
  const w = opts.group === false ? whole : groupThousands(whole);
  return (neg ? '-' : '') + w + (frac ? '.' + frac : '');
}

/** 125050, "NGN" -> "₦1,250.50" */
export function formatMoney(amount: Minor, currency: string, opts: { symbol?: boolean; trimZeros?: boolean } = {}): string {
  const info = currencyInfo(currency);
  const body = formatScaled(Math.abs(amount), info.digits, { trimZeros: opts.trimZeros });
  const sign = amount < 0 ? '-' : '';
  if (opts.symbol === false) return sign + body;
  return info.symbolAfter ? `${sign}${body} ${info.symbol}` : `${sign}${info.symbol}${body}`;
}

/**
 * Short form for side notes: 30000000, "NGN" -> "₦300k"; 125000000 -> "₦1.25m".
 * Amounts under 10,000 keep the full format without zero decimals.
 */
export function formatCompact(amount: Minor, currency: string): string {
  const info = currencyInfo(currency);
  const major = Math.abs(amount) / 10 ** info.digits;
  if (major < 10_000) return formatMoney(amount, currency, { trimZeros: true });
  const [n, unit] = major >= 1_000_000_000 ? [major / 1e9, 'bn'] : major >= 1_000_000 ? [major / 1e6, 'm'] : [major / 1e3, 'k'];
  const body = `${n >= 100 ? Math.round(n) : Math.round(n * 100) / 100}${unit}`;
  const sign = amount < 0 ? '-' : '';
  return info.symbolAfter ? `${sign}${body} ${info.symbol}` : `${sign}${info.symbol}${body}`;
}

/** For prefilling an input: 125050 -> "1250.50" (no grouping, no symbol). */
export function moneyToInput(amount: Minor, currency: string): string {
  return formatScaled(amount, currencyInfo(currency).digits, { group: false, trimZeros: true });
}

/** 1500 -> "1.5" */
export function formatQuantity(qtyMilli: number): string {
  return formatScaled(qtyMilli, 3, { trimZeros: true });
}

/** 750 -> "7.5" */
export function formatPercent(bp: number): string {
  return formatScaled(bp, 2, { trimZeros: true, group: false });
}

/**
 * Split a formatted amount so the minor digits can be set in a muted colour:
 * 4498875, "NGN" -> { main: "₦44,988", minor: ".75" }.
 */
export function splitMoney(amount: Minor, currency: string): { main: string; minor: string } {
  const s = formatMoney(amount, currency);
  const info = currencyInfo(currency);
  if (info.digits === 0 || info.symbolAfter) return { main: s, minor: '' };
  const i = s.lastIndexOf('.');
  return i < 0 ? { main: s, minor: '' } : { main: s.slice(0, i), minor: s.slice(i) };
}

// ---------------------------------------------------------------------------
// Multi-currency: documents are billed in the client's currency and roll up
// to the business's base currency at the rate on the day.
// ---------------------------------------------------------------------------

/** Rates are stored as integer micro-units: base units per 1 unit of the billed currency × 10^6. */
export const RATE_SCALE = 1_000_000;

/** "2000" (₦ per £) -> 2_000_000_000. Up to 6 decimal places. */
export function parseRate(text: string): number | null {
  const v = parseScaled(text, 6);
  return v === null || v <= 0 ? null : v;
}

export function formatRate(rateMicro: number): string {
  return formatScaled(rateMicro, 6, { trimZeros: true });
}

/**
 * Convert an amount in `from` minor units to `to` minor units:
 *   to = round(amount × rate × 10^digits(to) / (10^6 × 10^digits(from)))
 * Exact, via BigInt.
 */
export function convertMinor(amount: Minor, from: string, to: string, rateMicro: number): Minor {
  if (from === to) return amount;
  assertInt(amount, 'amount');
  assertInt(rateMicro, 'rate');
  const df = currencyInfo(from).digits;
  const dt = currencyInfo(to).digits;
  const num = BigInt(amount) * BigInt(rateMicro) * 10n ** BigInt(dt);
  const den = BigInt(RATE_SCALE) * 10n ** BigInt(df);
  const neg = num < 0n;
  const a = neg ? -num : num;
  let q = a / den;
  if ((a % den) * 2n >= den) q += 1n;
  return toSafeNumber(neg ? -q : q);
}
