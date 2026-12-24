// Motor de envío de la cola (architecture.md, "Envío"). No importa SQLite, Supabase ni Expo:
// todo llega por parámetros, así se prueba con simulados.

import {
  classifyFailure,
  retryDelayMs,
  type OutboxOp,
  type ReportFields,
} from './syncRules';

export type ReportState = 'synced' | 'pending' | 'error' | 'conflict';

export type SyncStore = {
  /** Operaciones listas para enviar: nextAttemptAt <= now, en orden de creación. */
  listDue(now: number): Promise<OutboxOp[]>;
  save(op: OutboxOp): Promise<void>;
  remove(reportId: string): Promise<void>;
  setReportState(reportId: string, state: ReportState): Promise<void>;
};

/** Operaciones del servidor. Lanzan SyncFailure ya clasificado. */
export type SyncRemote = {
  createReport(reportId: string, fields: ReportFields, createdAt: string): Promise<void>;
  /** Lanza 'conflict' si el reporte ya no está pendiente o no existe. */
  updateReport(reportId: string, patch: Partial<ReportFields> & { photoPath?: string | null }): Promise<void>;
  deleteReport(reportId: string): Promise<void>;
  uploadPhoto(path: string, localUri: string): Promise<void>;
  removePhoto(path: string): Promise<void>;
};

export type SyncHooks = {
  now(): number;
  isOnline(): Promise<boolean>;
  /** Ruta nueva en Storage para la foto de un reporte. */
  newPhotoPath(reportId: string): string;
  /** Intenta renovar la sesión. Devuelve false si no fue posible. */
  refreshSession(): Promise<boolean>;
  /** Trae la versión del servidor y avisa al autor de que su cambio no se aplicó. */
  onConflict(reportId: string): Promise<void>;
  deleteLocalFile(uri: string): Promise<void>;
};

export type SyncOutcome = {
  synced: number;
  failed: number;
  /** Cuándo conviene volver a intentar, o null si toca esperar una activación. */
  nextRetryAt: number | null;
  stoppedForAuth: boolean;
};

export type SyncDeps = {
  store: SyncStore;
  remote: SyncRemote;
  hooks: SyncHooks;
  /** Activación del usuario o de la red: ignora las esperas de reintento. */
  force?: boolean;
};

export async function runOutbox(deps: SyncDeps): Promise<SyncOutcome> {
  const { store, hooks } = deps;
  const outcome: SyncOutcome = { synced: 0, failed: 0, nextRetryAt: null, stoppedForAuth: false };

  if (!(await hooks.isOnline())) return outcome;

  const ops = await store.listDue(deps.force ? Number.MAX_SAFE_INTEGER : hooks.now());
  let renewedSession = false;

  for (const pending of ops) {
    // progress guarda el avance real del envío: si falla un paso, el reintento parte de ahí.
    const progress: Progress = { op: pending };

    // Un mismo reporte puede necesitar repetir el paso tras renovar la sesión.
    for (;;) {
      try {
        await sendOp(progress, deps);
        const sent = progress.op;
        await store.remove(sent.reportId);
        await store.setReportState(sent.reportId, 'synced');
        // La copia local de la foto ya llegó al servidor: se borra del celular.
        if (sent.photoLocalUri) await hooks.deleteLocalFile(sent.photoLocalUri);
        outcome.synced += 1;
        break;
      } catch (caught) {
        // Se leen los datos del progreso real, no los del inicio del intento.
        const op = progress.op;
        const action = classifyFailure(caught);
        const message = caught instanceof Error ? caught.message : 'Error desconocido';

        if (action === 'auth') {
          if (!renewedSession && (await hooks.refreshSession())) {
            renewedSession = true;
            continue;
          }
          outcome.stoppedForAuth = true;
          return outcome;
        }

        if (action === 'conflict') {
          await store.remove(op.reportId);
          await hooks.onConflict(op.reportId);
          outcome.failed += 1;
          break;
        }

        if (action === 'fatal') {
          await store.save({ ...op, attempts: op.attempts + 1, lastError: message, nextAttemptAt: Number.MAX_SAFE_INTEGER });
          await store.setReportState(op.reportId, 'error');
          outcome.failed += 1;
          break;
        }

        // Reintento: se guarda el intento y la espera. Se detiene la cola para respetar el orden.
        const attempts = op.attempts + 1;
        const delay = retryDelayMs(attempts);
        const retryOp: OutboxOp = {
          ...op,
          attempts,
          lastError: message,
          nextAttemptAt: delay === null ? Number.MAX_SAFE_INTEGER : hooks.now() + delay,
        };
        await store.save(retryOp);
        await store.setReportState(op.reportId, 'pending');
        outcome.failed += 1;
        outcome.nextRetryAt = delay === null ? null : retryOp.nextAttemptAt;
        return outcome;
      }
    }
  }

  return outcome;
}

type Progress = { op: OutboxOp };

/**
 * Envía una operación en pasos. Cada paso guarda su avance, así un corte de red no repite
 * lo que ya llegó al servidor (reintentar nunca crea un reporte duplicado).
 */
async function sendOp(progress: Progress, deps: SyncDeps): Promise<void> {
  const { store, remote, hooks } = deps;
  const op = progress.op;

  async function advance(next: OutboxOp): Promise<void> {
    progress.op = next;
    await store.save(next);
  }

  if (op.kind === 'delete') {
    await remote.deleteReport(op.reportId);
    if (op.oldPhotoPath) await remote.removePhoto(op.oldPhotoPath).catch(() => undefined);
    return;
  }

  if (op.kind === 'create' && !op.remoteCreated) {
    await remote.createReport(op.reportId, op.fields as ReportFields, op.createdAt);
    await advance({ ...progress.op, remoteCreated: true });
  }

  if (progress.op.photoLocalUri && !progress.op.photoDone) {
    const photoPath = progress.op.photoPath ?? hooks.newPhotoPath(op.reportId);
    if (!progress.op.photoPath) await advance({ ...progress.op, photoPath });
    await remote.uploadPhoto(photoPath, progress.op.photoLocalUri);
    await advance({ ...progress.op, photoDone: true });
  }

  const current = progress.op;

  // Lo que cambia en la fila del reporte: la foto nueva, la foto quitada y los campos en edición.
  const photoPatch: { photoPath?: string | null } = current.photoDone
    ? { photoPath: current.photoPath }
    : current.removePhoto
      ? { photoPath: null }
      : {};

  const fieldPatch = current.kind === 'update' ? current.fields : {};
  const patch = { ...fieldPatch, ...photoPatch };
  if (Object.keys(patch).length > 0) {
    await remote.updateReport(current.reportId, patch);
  }

  // La foto anterior ya no la usa el reporte: se borra. Un fallo aquí no revierte el cambio.
  const newPath = current.photoDone ? current.photoPath : current.removePhoto ? null : undefined;
  if (current.oldPhotoPath && newPath !== undefined && newPath !== current.oldPhotoPath) {
    await remote.removePhoto(current.oldPhotoPath).catch(() => undefined);
  }
}
