const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

/** Local calendar date as YYYY-MM-DD. */
export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map((p) => parseInt(p, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(s: string, days: number): string {
  const d = parseIsoDate(s);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

/** "2026-12-07" -> "7 Dec 2026" */
export function formatDate(s: string | null | undefined): string {
  if (!s) return '';
  const d = parseIsoDate(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "2026-12-14" -> "14 Dec", or "Today" for today. */
export function shortDate(s: string): string {
  if (s === isoDate()) return 'Today';
  const d = parseIsoDate(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Days from today until the date (negative when overdue). */
export function daysUntil(s: string): number {
  const today = parseIsoDate(isoDate());
  const target = parseIsoDate(s);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function startOfMonthMs(d: Date = new Date()): number {
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

export function monthName(d: Date = new Date()): string {
  return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()];
}

export function greeting(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
