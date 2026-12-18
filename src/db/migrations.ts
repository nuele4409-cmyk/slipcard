import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

/**
 * Hand-written, append-only migrations keyed on PRAGMA user_version.
 * Never edit a shipped entry; add a new one to the end.
 * Must stay in step with ./schema.ts.
 */
const MIGRATIONS: string[] = [
  // v1: initial schema
  `
  CREATE TABLE IF NOT EXISTS business (
    id INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    logo_data_uri TEXT,
    bank_name TEXT NOT NULL DEFAULT '',
    account_name TEXT NOT NULL DEFAULT '',
    account_number TEXT NOT NULL DEFAULT '',
    payment_note TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL DEFAULT 'USD',
    tax_label TEXT NOT NULL DEFAULT 'VAT',
    tax_rate_bp INTEGER NOT NULL DEFAULT 0,
    invoice_prefix TEXT NOT NULL DEFAULT 'INV-',
    receipt_prefix TEXT NOT NULL DEFAULT 'RCT-',
    next_invoice_no INTEGER NOT NULL DEFAULT 1,
    next_receipt_no INTEGER NOT NULL DEFAULT 1,
    template_id TEXT NOT NULL DEFAULT 'minimal',
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS clients_name_idx ON clients (name);

  CREATE TABLE IF NOT EXISTS saved_items (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    unit_price_minor INTEGER NOT NULL,
    currency TEXT NOT NULL,
    use_count INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS saved_items_name_idx ON saved_items (name);

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL,
    number TEXT NOT NULL,
    status TEXT NOT NULL,
    client_id TEXT,
    client_name TEXT NOT NULL DEFAULT '',
    client_phone TEXT NOT NULL DEFAULT '',
    client_email TEXT NOT NULL DEFAULT '',
    client_address TEXT NOT NULL DEFAULT '',
    issue_date TEXT NOT NULL,
    due_date TEXT,
    currency TEXT NOT NULL,
    discount_type TEXT NOT NULL DEFAULT 'none',
    discount_value INTEGER NOT NULL DEFAULT 0,
    tax_label TEXT NOT NULL DEFAULT 'VAT',
    tax_rate_bp INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    template_id TEXT NOT NULL DEFAULT 'minimal',
    payment_method TEXT NOT NULL DEFAULT '',
    subtotal_minor INTEGER NOT NULL DEFAULT 0,
    discount_minor INTEGER NOT NULL DEFAULT 0,
    tax_minor INTEGER NOT NULL DEFAULT 0,
    total_minor INTEGER NOT NULL DEFAULT 0,
    paid_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS documents_created_idx ON documents (created_at);
  CREATE INDEX IF NOT EXISTS documents_status_idx ON documents (status);
  CREATE INDEX IF NOT EXISTS documents_client_idx ON documents (client_id);

  CREATE TABLE IF NOT EXISTS line_items (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    description TEXT NOT NULL,
    qty_milli INTEGER NOT NULL,
    unit_price_minor INTEGER NOT NULL,
    amount_minor INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS line_items_doc_idx ON line_items (document_id);
  `,
  // v2: multi-currency, tax IDs, payout rails, signature, v2 themes
  `
  ALTER TABLE business ADD COLUMN tax_id TEXT NOT NULL DEFAULT '';
  ALTER TABLE business ADD COLUMN payout_kind TEXT NOT NULL DEFAULT 'bank';
  ALTER TABLE business ADD COLUMN bank_code TEXT NOT NULL DEFAULT '';
  ALTER TABLE business ADD COLUMN iban TEXT NOT NULL DEFAULT '';
  ALTER TABLE business ADD COLUMN swift TEXT NOT NULL DEFAULT '';
  ALTER TABLE business ADD COLUMN pay_link TEXT NOT NULL DEFAULT '';
  ALTER TABLE business ADD COLUMN pay_link_provider TEXT NOT NULL DEFAULT '';
  ALTER TABLE business ADD COLUMN signature_name TEXT NOT NULL DEFAULT '';

  ALTER TABLE clients ADD COLUMN currency TEXT NOT NULL DEFAULT '';
  ALTER TABLE clients ADD COLUMN tax_id TEXT NOT NULL DEFAULT '';

  ALTER TABLE documents ADD COLUMN client_tax_id TEXT NOT NULL DEFAULT '';
  ALTER TABLE documents ADD COLUMN base_currency TEXT NOT NULL DEFAULT '';
  ALTER TABLE documents ADD COLUMN fx_rate_micro INTEGER NOT NULL DEFAULT 1000000;
  ALTER TABLE documents ADD COLUMN base_total_minor INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE documents ADD COLUMN payment_ref TEXT NOT NULL DEFAULT '';

  UPDATE documents SET base_currency = currency, base_total_minor = total_minor;
  CREATE INDEX IF NOT EXISTS documents_paid_idx ON documents (paid_at);

  UPDATE business SET template_id = CASE template_id
    WHEN 'minimal' THEN 'default' WHEN 'emerald' THEN 'forest' WHEN 'midnight' THEN 'default'
    WHEN 'coral' THEN 'terracotta' WHEN 'ledger' THEN 'monochrome' ELSE template_id END;
  UPDATE documents SET template_id = CASE template_id
    WHEN 'minimal' THEN 'default' WHEN 'emerald' THEN 'forest' WHEN 'midnight' THEN 'default'
    WHEN 'coral' THEN 'terracotta' WHEN 'ledger' THEN 'monochrome' ELSE template_id END;
  `,
];

export function migrate(db: SQLiteDatabase) {
  // WAL on device only: the web build's SQLite (OPFS) rejects it.
  if (Platform.OS !== 'web') db.execSync('PRAGMA journal_mode = WAL;');
  db.execSync('PRAGMA foreign_keys = ON;');
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    db.withTransactionSync(() => {
      db.execSync(sql);
      db.execSync(`PRAGMA user_version = ${version + 1}`);
    });
    version += 1;
  }
}

export const SCHEMA_VERSION = MIGRATIONS.length;
