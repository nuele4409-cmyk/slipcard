import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { db, notifyChange } from '@/db/client';
import { business, clients, documents, lineItems, savedItems } from '@/db/schema';
import { BACKUP_TABLES, parseBackup, type BackupData } from './backupFormat';

export { BackupError, parseBackup, type BackupData } from './backupFormat';

/** Everything on this phone as one JSON object. Logos stay inline as data URIs. */
export function backupJson(): string {
  return JSON.stringify(
    {
      app: 'slipcard',
      version: 1,
      exportedAt: new Date().toISOString(),
      business: db.select().from(business).all(),
      clients: db.select().from(clients).all(),
      savedItems: db.select().from(savedItems).all(),
      documents: db.select().from(documents).all(),
      lineItems: db.select().from(lineItems).all(),
    },
    null,
    2,
  );
}

/** Writes the backup to a dated file and opens the share sheet (or downloads it on web). */
export async function shareBackup(): Promise<void> {
  const json = backupJson();
  const name = `slipcard-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  if (!(await Sharing.isAvailableAsync())) throw new Error('NoShareTarget');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Slipcard backup' });
}

/** The tables in a backup, in the order they are written back (parents first). */
const TABLES = { business, clients, savedItems, documents, lineItems } as const;

/** Rows per INSERT, well under SQLite's bound-variable limit. */
const CHUNK = 50;

/**
 * Replaces everything on this phone with the backup, in one transaction: if
 * any row fails, nothing changes.
 */
export function restoreBackup(data: BackupData) {
  db.transaction((tx) => {
    for (const t of [...BACKUP_TABLES].reverse()) tx.delete(TABLES[t]).run();
    for (const t of BACKUP_TABLES) {
      const rows = data[t];
      for (let i = 0; i < rows.length; i += CHUNK) {
        // Rows come from our own export, which used the same column names.
        tx.insert(TABLES[t])
          .values(rows.slice(i, i + CHUNK) as never)
          .run();
      }
    }
  });
  notifyChange();
}

/** Developer reset: deletes every business, client, item and document on this phone. */
export function eraseEverything() {
  db.transaction((tx) => {
    for (const t of [...BACKUP_TABLES].reverse()) tx.delete(TABLES[t]).run();
  });
  notifyChange();
}

/** Lets the owner pick a backup file and returns its parsed contents, or null if they cancelled. */
export async function pickBackup(): Promise<BackupData | null> {
  const DocumentPicker = await import('expo-document-picker');
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  const text = Platform.OS === 'web' ? await (asset.file ? asset.file.text() : fetch(asset.uri).then((r) => r.text())) : await new File(asset.uri).text();
  return parseBackup(text);
}
