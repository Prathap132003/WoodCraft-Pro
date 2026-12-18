import * as SQLite from 'expo-sqlite';

/**
 * Local device database. Holds only work-in-progress:
 *  - outbox: writes waiting to reach the server (offline queue)
 *  - drafts: unsaved form input
 * Server data is cached by TanStack Query, not stored here.
 */
const SCHEMA = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS outbox (
  op_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  file_uri TEXT,
  label TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS outbox_user_idx ON outbox (user_id, status, created_at);
CREATE TABLE IF NOT EXISTS drafts (
  key TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('woodcraft.db').then(async (db) => {
      await db.execAsync(SCHEMA);
      return db;
    });
  }
  return dbPromise;
}

// ---------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------
export async function saveDraft(userId: string, key: string, value: unknown) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO drafts (key, user_id, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
    `${userId}:${key}`,
    userId,
    JSON.stringify(value),
    Date.now(),
  );
}

export async function loadDraft<T>(userId: string, key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM drafts WHERE key = ?', `${userId}:${key}`);
  return row ? (JSON.parse(row.value) as T) : null;
}

export async function clearDraft(userId: string, key: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM drafts WHERE key = ?', `${userId}:${key}`);
}
