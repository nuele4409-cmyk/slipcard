import type { ListRowProps } from '@/components/ui/lists';
import type { Document } from '@/db/schema';
import { daysUntil, formatDate, isoDate, shortDate } from '@/lib/dates';
import { formatCompact } from '@/lib/money';
import { getTemplate } from '@/templates';

/** Title Case status for a document row's tinted pill. */
export function docStatus(d: Pick<Document, 'status' | 'dueDate'>): NonNullable<ListRowProps['status']> {
  if (d.status === 'paid') return { tone: 'positive', label: 'Paid' };
  if (!d.dueDate) return { tone: 'warning', label: 'Unpaid' };
  const n = daysUntil(d.dueDate);
  if (n < 0) return { tone: 'danger', label: 'Overdue' };
  if (n === 0) return { tone: 'warning', label: 'Due today' };
  return { tone: 'warning', label: `Due in ${n} ${n === 1 ? 'day' : 'days'}` };
}

/**
 * A recent-documents row: billed amount on the right; for foreign documents
 * the base-currency roll-up sits beside the status pill ("≈ ₦300k").
 */
export function docRow(d: Document, base: string, onPress?: () => void): ListRowProps {
  return {
    title: d.clientName || 'Customer',
    subtitle: `${d.number} · ${shortDate(isoDate(new Date(d.createdAt)))}`,
    note: d.currency !== base ? `≈ ${formatCompact(d.baseTotalMinor, base)}` : undefined,
    accent: getTemplate(d.templateId).accent,
    mono: true,
    avatar: { name: d.clientName || '?' },
    amount: { value: d.totalMinor, currency: d.currency },
    status: docStatus(d),
    onPress,
  };
}

export function dueLine(d: Pick<Document, 'dueDate'>) {
  return d.dueDate ? `due ${formatDate(d.dueDate).replace(/ \d{4}$/, '')}` : '';
}
