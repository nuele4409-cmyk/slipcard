/**
 * The backup file format, kept free of database and native imports so it can
 * be unit tested.
 */

/** Table keys in a backup, in the order they are written back (parents first). */
export const BACKUP_TABLES = ['business', 'clients', 'savedItems', 'documents', 'lineItems'] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export type BackupData = { exportedAt: string } & Record<BackupTable, Record<string, unknown>[]>;

/** A backup that can't be restored; `message` is written for the owner. */
export class BackupError extends Error {}

const NOT_A_BACKUP = 'This file is not a Slipcard backup.';
const DAMAGED = 'This backup is incomplete or damaged.';

/**
 * Checks that text is a Slipcard backup this version can read and returns its
 * rows. Nothing is written here.
 */
export function parseBackup(text: string): BackupData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError(NOT_A_BACKUP);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new BackupError(NOT_A_BACKUP);
  const o = raw as Record<string, unknown>;
  if (o.app !== 'slipcard') throw new BackupError(NOT_A_BACKUP);
  if (o.version !== 1) throw new BackupError('This backup was made by a newer version of Slipcard. Update the app, then try again.');
  const rows = {} as Record<BackupTable, Record<string, unknown>[]>;
  for (const t of BACKUP_TABLES) {
    const v = o[t];
    if (!Array.isArray(v) || !v.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r))) throw new BackupError(DAMAGED);
    rows[t] = v as Record<string, unknown>[];
  }
  if (rows.business.length !== 1) throw new BackupError(DAMAGED);
  return { exportedAt: typeof o.exportedAt === 'string' ? o.exportedAt : '', ...rows };
}
