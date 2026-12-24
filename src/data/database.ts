import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'georeporte.db';

/** Versión del esquema. Cada cambio de tablas sube este número y agrega un bloque de migración. */
export const SCHEMA_VERSION = 1;

const SCHEMA_V1 = `
CREATE TABLE reports (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  accuracy_m REAL,
  address TEXT,
  temperature_c REAL,
  weather_code INTEGER,
  photo_path TEXT,
  local_photo_uri TEXT,
  rejection_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  is_mine INTEGER NOT NULL DEFAULT 0,
  sync_state TEXT NOT NULL DEFAULT 'synced'
);
CREATE INDEX reports_created_idx ON reports (created_at DESC, id DESC);

-- Una sola operación por reporte. El payload es la operación completa en JSON.
CREATE TABLE outbox (
  report_id TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  next_attempt_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX outbox_due_idx ON outbox (next_attempt_at, created_at);

CREATE TABLE meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

/** Lo que corre al abrir la base: crea o actualiza el esquema según PRAGMA user_version. */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error('El esquema de la base es más nuevo que esta versión de la app.');
  }
  if (current === SCHEMA_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (current < 1) await db.execAsync(SCHEMA_V1);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
