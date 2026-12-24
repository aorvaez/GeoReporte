// Repositorio local de reportes y de la cola de envío. Es la única capa que habla con SQLite.
// Las pantallas no lo usan directamente: pasan por los hooks.

import type { SQLiteDatabase } from 'expo-sqlite';

import type { Category, Priority, Report, Status } from '../domain/report';
import { buildFilterSql, EMPTY_FILTER, type ReportFilter } from '../domain/reportFilters';
import type { OutboxOp } from '../sync/syncRules';
import type { ReportState, SyncStore } from '../sync/engine';

export type SyncState = ReportState;

/** Reporte local: lo que muestra la app más su estado de envío y la foto del celular. */
export type LocalReport = Report & {
  syncState: SyncState;
  /** Foto del celular que aún no se envió; tiene prioridad para mostrarla. */
  localPhotoUri: string | null;
};

type ReportRow = {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  address: string | null;
  temperature_c: number | null;
  weather_code: number | null;
  photo_path: string | null;
  local_photo_uri: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  is_mine: number;
  sync_state: SyncState;
};

function fromRow(row: ReportRow): LocalReport {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracyM: row.accuracy_m,
    address: row.address,
    temperatureC: row.temperature_c,
    weatherCode: row.weather_code,
    photoPath: row.photo_path,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isMine: row.is_mine === 1,
    syncState: row.sync_state,
    localPhotoUri: row.local_photo_uri,
  };
}

export async function listLocalReports(
  db: SQLiteDatabase,
  offset: number,
  limit: number,
  filter: ReportFilter = EMPTY_FILTER,
): Promise<LocalReport[]> {
  const { where, params } = buildFilterSql(filter);
  const rows = await db.getAllAsync<ReportRow>(
    `SELECT * FROM reports ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );
  return rows.map(fromRow);
}

/** Estado y categoría de todos los reportes guardados, para el resumen. */
export async function listLocalStatusCategories(
  db: SQLiteDatabase,
): Promise<{ status: Status; category: Category }[]> {
  return db.getAllAsync<{ status: Status; category: Category }>('SELECT status, category FROM reports');
}

export async function getLocalReport(db: SQLiteDatabase, id: string): Promise<LocalReport | null> {
  const row = await db.getFirstAsync<ReportRow>('SELECT * FROM reports WHERE id = ?', id);
  return row ? fromRow(row) : null;
}

export async function writeLocalReport(db: SQLiteDatabase, report: LocalReport): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO reports (
      id, title, description, category, priority, status, latitude, longitude, accuracy_m, address,
      temperature_c, weather_code, photo_path, local_photo_uri, rejection_reason, created_at, updated_at,
      is_mine, sync_state
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    report.id,
    report.title,
    report.description,
    report.category,
    report.priority,
    report.status,
    report.latitude,
    report.longitude,
    report.accuracyM,
    report.address,
    report.temperatureC,
    report.weatherCode,
    report.photoPath,
    report.localPhotoUri,
    report.rejectionReason,
    report.createdAt,
    report.updatedAt,
    report.isMine ? 1 : 0,
    report.syncState,
  );
}

export async function deleteLocalReport(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM reports WHERE id = ?', id);
}

export async function getOutboxOp(db: SQLiteDatabase, reportId: string): Promise<OutboxOp | null> {
  const row = await db.getFirstAsync<{ payload: string }>('SELECT payload FROM outbox WHERE report_id = ?', reportId);
  return row ? (JSON.parse(row.payload) as OutboxOp) : null;
}

/** Operaciones de la cola como SyncStore del motor de envío. */
export function createOutboxStore(db: SQLiteDatabase): SyncStore {
  return {
    async listDue(now) {
      const rows = await db.getAllAsync<{ payload: string }>(
        'SELECT payload FROM outbox WHERE next_attempt_at <= ? ORDER BY created_at ASC',
        now,
      );
      return rows.map((row) => JSON.parse(row.payload) as OutboxOp);
    },
    async save(op) {
      await db.runAsync(
        'INSERT OR REPLACE INTO outbox (report_id, payload, created_at, next_attempt_at) VALUES (?, ?, ?, ?)',
        op.reportId,
        JSON.stringify(op),
        op.createdAt,
        op.nextAttemptAt,
      );
    },
    async remove(reportId) {
      await db.runAsync('DELETE FROM outbox WHERE report_id = ?', reportId);
    },
    async setReportState(reportId, state) {
      await db.runAsync('UPDATE reports SET sync_state = ? WHERE id = ?', state, reportId);
    },
  };
}

export async function hasOutboxOp(db: SQLiteDatabase, reportId: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM outbox WHERE report_id = ?', reportId);
  return (row?.n ?? 0) > 0;
}

export async function countOutbox(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM outbox');
  return row?.n ?? 0;
}

/**
 * Guarda la versión del servidor. Nunca pisa un reporte con cambios sin enviar.
 * Si complete es true, borra los reportes sincronizados que el servidor ya no tiene.
 */
export async function applyServerReports(db: SQLiteDatabase, reports: Report[], complete: boolean): Promise<void> {
  await db.withTransactionAsync(async () => {
    const serverIds = new Set(reports.map((report) => report.id));

    for (const report of reports) {
      if (await hasOutboxOp(db, report.id)) continue;
      await writeLocalReport(db, { ...report, syncState: 'synced', localPhotoUri: null });
    }

    if (complete) {
      const local = await db.getAllAsync<{ id: string }>(
        "SELECT id FROM reports WHERE sync_state = 'synced'",
      );
      for (const row of local) {
        if (!serverIds.has(row.id) && !(await hasOutboxOp(db, row.id))) {
          await deleteLocalReport(db, row.id);
        }
      }
    }
  });
}

/** Rutas de las fotos guardadas en el celular que aún no se han enviado. */
export async function listKeptPhotoUris(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ local_photo_uri: string }>(
    'SELECT local_photo_uri FROM reports WHERE local_photo_uri IS NOT NULL',
  );
  return rows.map((row) => row.local_photo_uri);
}

/** Borra todos los datos locales (al cerrar sesión o cuando entra otra cuenta). */
export async function wipeLocalData(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM outbox; DELETE FROM reports;');
  });
}

export async function getMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setMeta(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
}

/**
 * Asocia la base local a un usuario. Si cambia la cuenta, se borran los datos del anterior
 * para que nunca vea ni envíe nada suyo.
 */
export async function bindOwner(db: SQLiteDatabase, userId: string): Promise<void> {
  const owner = await getMeta(db, 'owner_id');
  if (owner === userId) return;
  await wipeLocalData(db);
  await setMeta(db, 'owner_id', userId);
}
