import type { SQLiteDatabase } from 'expo-sqlite';

import type { ReportDraft } from '../domain/reportRules';
import { queueChange, type Change, type ReportFields } from '../sync/syncRules';
import { createOutboxStore, deleteLocalReport, getOutboxOp, writeLocalReport, type LocalReport } from './reportStore';

/**
 * Guarda un cambio local y lo deja en la cola, en una sola transacción.
 * Devuelve la foto del celular que ya no hace falta, para borrarla después.
 */
export async function commitLocalChange(
  db: SQLiteDatabase,
  reportId: string,
  change: Change,
  nextRow: LocalReport | null,
): Promise<string | null> {
  let discardPhotoUri: string | null = null;

  await db.withTransactionAsync(async () => {
    const existing = await getOutboxOp(db, reportId);
    const result = queueChange(reportId, existing, change);
    const store = createOutboxStore(db);

    if (result.op) {
      await store.save(result.op);
    } else {
      await store.remove(reportId);
    }

    if (nextRow) {
      await writeLocalReport(db, nextRow);
    } else {
      await deleteLocalReport(db, reportId);
    }

    discardPhotoUri = result.discardPhotoUri;
  });

  return discardPhotoUri;
}

/** Fila local de un reporte nuevo, todavía sin enviar. */
export function buildNewRow(id: string, fields: ReportFields, createdAt: string, localPhotoUri: string | null): LocalReport {
  return {
    id,
    title: fields.title,
    description: fields.description,
    category: fields.category,
    priority: fields.priority,
    status: 'pending',
    latitude: fields.latitude,
    longitude: fields.longitude,
    accuracyM: fields.accuracyM,
    address: fields.address,
    temperatureC: null,
    weatherCode: null,
    photoPath: null,
    rejectionReason: null,
    createdAt,
    updatedAt: createdAt,
    isMine: true,
    syncState: 'pending',
    localPhotoUri,
  };
}

/** Convierte el borrador del formulario en los campos que viajan en la cola. */
export function fieldsFromDraft(draft: ReportDraft): ReportFields | null {
  if (!draft.location) return null;
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category,
    priority: draft.priority,
    latitude: draft.location.latitude,
    longitude: draft.location.longitude,
    accuracyM: draft.location.accuracyM,
    address: draft.address,
  };
}
