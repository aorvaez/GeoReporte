// Ciclo de sincronización: envía la cola y después descarga los cambios del servidor.

import type { SQLiteDatabase } from 'expo-sqlite';

import {
  applyServerReports,
  createOutboxStore,
  deleteLocalReport,
  getLocalReport,
  setMeta,
} from '../data/reportStore';
import { deleteKeptPhoto } from '../device/files';
import { runOutbox, type SyncOutcome } from './engine';
import { createSyncHooks, createSyncRemote, getServerReport, listAllServerReports } from './remoteAdapter';

/** Un ciclo completo: envío de la cola y luego descarga. Devuelve el resultado del envío. */
export async function runSyncCycle(db: SQLiteDatabase, options: { force?: boolean } = {}): Promise<SyncOutcome> {
  const outcome = await runOutbox({
    store: createOutboxStore(db),
    remote: createSyncRemote(),
    hooks: createSyncHooks({
      deleteLocalFile: deleteKeptPhoto,
      onConflict: (reportId) => handleConflict(db, reportId),
    }),
    force: options.force,
  });

  if (!outcome.stoppedForAuth) {
    try {
      await pullServerReports(db);
    } catch {
      // Sin conexión no hay descarga; los datos locales siguen disponibles.
    }
  }

  return outcome;
}

/** Descarga la lista completa del servidor y la guarda sin pisar cambios locales pendientes. */
export async function pullServerReports(db: SQLiteDatabase): Promise<void> {
  const reports = await listAllServerReports();
  await applyServerReports(db, reports, true);
  await setMeta(db, 'last_pull_at', new Date().toISOString());
}

/**
 * El servidor rechazó un cambio: se trae su versión y el autor ve el aviso en el reporte.
 * Si el reporte ya no existe en el servidor, se borra la copia local.
 */
async function handleConflict(db: SQLiteDatabase, reportId: string): Promise<void> {
  const server = await getServerReport(reportId).catch(() => undefined);
  if (server === undefined) return;

  if (server === null) {
    await deleteLocalReport(db, reportId);
    return;
  }

  await applyServerReports(db, [server], false);
  if (await getLocalReport(db, reportId)) {
    await createOutboxStore(db).setReportState(reportId, 'conflict');
  }
}
