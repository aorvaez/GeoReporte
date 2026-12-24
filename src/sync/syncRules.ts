// Reglas de la cola de envío (architecture.md, "Sincronización"). Funciones puras: sin SQLite, red ni Expo.

import type { Category, Priority } from '../domain/report';

export type ReportFields = {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  address: string | null;
};

export type OpKind = 'create' | 'update' | 'delete';

/** Una operación pendiente por reporte. Guarda en qué paso del envío quedó para no repetirlo. */
export type OutboxOp = {
  reportId: string;
  kind: OpKind;
  fields: Partial<ReportFields>;
  /** Foto nueva que falta subir. */
  photoLocalUri: string | null;
  /** El autor quitó la foto que tenía el reporte en el servidor. */
  removePhoto: boolean;
  /** Foto que el reporte tiene en el servidor antes de estos cambios. */
  oldPhotoPath: string | null;
  /** Ruta en Storage asignada a la foto nueva antes de subirla. */
  photoPath: string | null;
  photoDone: boolean;
  /** El reporte ya existe en el servidor: no se vuelve a crear al reintentar. */
  remoteCreated: boolean;
  attempts: number;
  nextAttemptAt: number;
  lastError: string | null;
  createdAt: string;
};

export type QueueChange =
  | { kind: 'create'; fields: ReportFields; photoLocalUri: string | null; createdAt: string }
  | {
      kind: 'update';
      fields: Partial<ReportFields>;
      photoLocalUri?: string | null;
      removePhoto?: boolean;
      oldPhotoPath: string | null;
    }
  | { kind: 'delete'; currentPhotoPath?: string | null };

export type QueueResult = {
  /** Operación resultante; null si no hay nada que enviar. */
  op: OutboxOp | null;
  /** Foto local que ya no se necesita y debe borrarse del celular. */
  discardPhotoUri: string | null;
};

/** Esperas entre reintentos: 2, 4, 8, 16 y 32 segundos (architecture.md). */
const RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 16_000, 32_000];

/** Milisegundos hasta el siguiente intento, o null si toca esperar otra activación. */
export function retryDelayMs(attempt: number): number | null {
  return RETRY_DELAYS_MS[attempt - 1] ?? null;
}

export type FailureKind = 'network' | 'timeout' | 'server' | 'rate_limited' | 'auth' | 'conflict' | 'rejected';

/** Error que lanza el adaptador de red ya clasificado. */
export class SyncFailure extends Error {
  readonly failure: FailureKind;

  constructor(failure: FailureKind, message: string) {
    super(message);
    this.name = 'SyncFailure';
    this.failure = failure;
  }
}

export type FailureAction = 'retry' | 'auth' | 'conflict' | 'fatal';

export function classifyFailure(error: unknown): FailureAction {
  if (error instanceof SyncFailure) {
    switch (error.failure) {
      case 'network':
      case 'timeout':
      case 'server':
      case 'rate_limited':
        return 'retry';
      case 'auth':
        return 'auth';
      case 'conflict':
        return 'conflict';
      case 'rejected':
        return 'fatal';
    }
  }
  // Un error que no reconocemos se reintenta: es mejor insistir que perder el reporte.
  return 'retry';
}

export type Change = QueueChange;

/**
 * Agrega un cambio a la cola. Como máximo hay una operación por reporte:
 * - Editar un reporte que aún no se envió cambia su misma operación de crear.
 * - Eliminar un reporte que nunca se envió descarta la operación.
 * - Eliminar uno que ya está en el servidor deja una operación de borrar.
 */
export function queueChange(reportId: string, existing: OutboxOp | null, change: Change): QueueResult {
  if (change.kind === 'delete') {
    if (existing && existing.kind === 'create' && !existing.remoteCreated) {
      return { op: null, discardPhotoUri: existing.photoLocalUri };
    }
    const base = existing ?? emptyOp(reportId, 'delete', '');
    return {
      op: {
        ...base,
        kind: 'delete',
        fields: {},
        photoLocalUri: null,
        removePhoto: false,
        photoPath: null,
        photoDone: false,
        oldPhotoPath: base.oldPhotoPath ?? change.currentPhotoPath ?? null,
      },
      discardPhotoUri: existing?.photoLocalUri ?? null,
    };
  }

  if (change.kind === 'create') {
    return {
      op: {
        ...emptyOp(reportId, 'create', change.createdAt),
        fields: change.fields,
        photoLocalUri: change.photoLocalUri,
      },
      discardPhotoUri: null,
    };
  }

  // Edición
  if (!existing) {
    const removePhoto = change.removePhoto === true && change.oldPhotoPath !== null;
    return {
      op: {
        ...emptyOp(reportId, 'update', new Date().toISOString()),
        remoteCreated: true,
        fields: change.fields,
        photoLocalUri: change.photoLocalUri ?? null,
        removePhoto,
        oldPhotoPath: change.oldPhotoPath,
      },
      discardPhotoUri: null,
    };
  }

  // Un reporte marcado para borrar no admite más cambios.
  if (existing.kind === 'delete') return { op: existing, discardPhotoUri: null };

  const hasNewPhoto = change.photoLocalUri !== undefined && change.photoLocalUri !== null;
  const removes = change.removePhoto === true;
  const discardPhotoUri = hasNewPhoto || removes ? existing.photoLocalUri : null;

  let photoFields: Pick<OutboxOp, 'photoLocalUri' | 'removePhoto' | 'photoPath' | 'photoDone'>;
  if (hasNewPhoto) {
    photoFields = { photoLocalUri: change.photoLocalUri ?? null, removePhoto: false, photoPath: null, photoDone: false };
  } else if (removes) {
    photoFields = {
      photoLocalUri: null,
      removePhoto: existing.oldPhotoPath !== null || change.oldPhotoPath !== null,
      photoPath: null,
      photoDone: false,
    };
  } else {
    photoFields = {
      photoLocalUri: existing.photoLocalUri,
      removePhoto: existing.removePhoto,
      photoPath: existing.photoPath,
      photoDone: existing.photoDone,
    };
  }

  return {
    op: {
      ...existing,
      ...photoFields,
      fields: { ...existing.fields, ...change.fields },
      oldPhotoPath: existing.oldPhotoPath ?? change.oldPhotoPath,
    },
    discardPhotoUri,
  };
}

function emptyOp(reportId: string, kind: OpKind, createdAt: string): OutboxOp {
  return {
    reportId,
    kind,
    fields: {},
    photoLocalUri: null,
    removePhoto: false,
    oldPhotoPath: null,
    photoPath: null,
    photoDone: false,
    remoteCreated: false,
    attempts: 0,
    nextAttemptAt: 0,
    lastError: null,
    createdAt,
  };
}
