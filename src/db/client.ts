import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync, openDatabaseSync } from 'expo-sqlite';
import { Platform } from 'react-native';
import { useMemo, useSyncExternalStore } from 'react';

import { migrate } from './migrations';
import * as schema from './schema';

const DB_NAME = 'slipcard.db';

/**
 * One local database for the whole app. Everything works offline; there is
 * no server copy. Opened and migrated synchronously on first use so screens
 * can read data without a loading state.
 *
 * On web the SQLite worker loads asynchronously, so the root layout awaits
 * `prepareDatabase()` before rendering anything that reads.
 */
type Db = ReturnType<typeof drizzle<typeof schema>>;
let instance: Db | null = null;

function open(): Db {
  if (!instance) {
    const sqlite = openDatabaseSync(DB_NAME);
    migrate(sqlite);
    instance = drizzle(sqlite, { schema });
  }
  return instance;
}

export const db = new Proxy({} as Db, {
  get(_, key) {
    const d = open();
    const v = Reflect.get(d, key, d);
    return typeof v === 'function' ? v.bind(d) : v;
  },
});

let preparing: Promise<void> | null = null;

/**
 * Resolves once synchronous database calls are safe. Runs once, however often
 * it is called (React runs effects twice in development).
 */
export function prepareDatabase(): Promise<void> {
  preparing ??= prepare();
  return preparing;
}

async function prepare(): Promise<void> {
  // On web the SQLite worker loads asynchronously; one async open waits for it
  // before the synchronous connection opens. Immediate on iOS and Android.
  if (Platform.OS === 'web') await openDatabaseAsync(DB_NAME);
  open();
}

// ---------------------------------------------------------------------------
// Change notifications: every write in ./repo calls notifyChange(), and
// useQuery() re-runs its reader. Cheap because all reads are local.
// ---------------------------------------------------------------------------

type Listener = () => void;
const listeners = new Set<Listener>();
let version = 0;

export function notifyChange() {
  version += 1;
  for (const l of listeners) l();
}

const getVersion = () => version;

export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/**
 * Run a synchronous local query and re-run it whenever data changes.
 * `deps` are the reader's inputs (search text, filters); they must be
 * primitives, since they are compared by value.
 */
export function useQuery<T>(reader: () => T, deps: readonly (string | number | boolean | null | undefined)[] = []): T {
  const v = useSyncExternalStore(subscribe, getVersion, getVersion);
  const key = JSON.stringify(deps);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => reader(), [v, key]);
}

export function newId(): string {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 10);
  return `${t}${r}`;
}
