// Adaptador entre el motor de envío y Supabase. Traduce errores a SyncFailure.

import * as Crypto from 'expo-crypto';

import { readPhotoBytes } from '../device/camera';
import { isOnline } from '../device/network';
import type { Report } from '../domain/report';
import { photoStoragePath } from '../domain/photoRules';
import { removeReportPhoto, uploadReportPhoto } from '../services/photoApi';
import { reverseGeocode } from '../services/geocoding';
import { fetchWeatherAt } from '../services/weather';
import { createReport, deleteReport, getReport, listReports, ReportConflictError, updateReport } from '../services/reportApi';
import { supabase } from '../services/supabase';
import type { SyncHooks, SyncRemote } from './engine';
import { SyncFailure, type FailureKind, type ReportFields } from './syncRules';

/** Convierte cualquier error de red o de Supabase en un tipo de fallo del motor. */
export function failureFromError(error: unknown): SyncFailure {
  if (error instanceof SyncFailure) return error;
  if (error instanceof ReportConflictError) return new SyncFailure('conflict', error.message);
  if (error instanceof TypeError) return new SyncFailure('network', 'Sin conexión.');

  const details = (typeof error === 'object' && error !== null ? error : {}) as {
    statusCode?: unknown;
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };
  const message = typeof details.message === 'string' ? details.message : 'Error al enviar.';
  const status = Number(details.statusCode ?? details.status);
  const code = typeof details.code === 'string' ? details.code : '';

  let kind: FailureKind = 'server';
  if (status === 401 || code === 'PGRST301' || code === 'PGRST302') kind = 'auth';
  else if (status === 429) kind = 'rate_limited';
  else if (status === 409 || code === '40001' || code === 'P0002') kind = 'conflict';
  else if (status >= 500) kind = 'server';
  else if (status >= 400 || code === '42501' || code.startsWith('22') || code === '23514') kind = 'rejected';

  return new SyncFailure(kind, message);
}

/** Subida repetida de la misma foto: el archivo ya llegó antes, así que no es un error. */
function isAlreadyUploaded(error: unknown): boolean {
  const details = (typeof error === 'object' && error !== null ? error : {}) as { statusCode?: unknown; message?: unknown };
  const message = typeof details.message === 'string' ? details.message.toLowerCase() : '';
  return Number(details.statusCode) === 409 || message.includes('already exists') || message.includes('duplicate');
}

/**
 * Completa la dirección (si no la tiene) y el clima de la hora de registro.
 * Son datos opcionales: si un servicio falla, ese dato queda vacío y el reporte se envía igual.
 */
export async function enrichNewReport(fields: ReportFields, createdAt: string) {
  const [address, weather] = await Promise.all([
    fields.address ?? reverseGeocode(fields.latitude, fields.longitude).catch(() => null),
    fetchWeatherAt(fields.latitude, fields.longitude, createdAt).catch(() => null),
  ]);
  return {
    address,
    temperatureC: weather?.temperatureC ?? null,
    weatherCode: weather?.weatherCode ?? null,
  };
}

export function createSyncRemote(): SyncRemote {
  return {
    async createReport(reportId: string, fields: ReportFields, createdAt: string) {
      try {
        const extra = await enrichNewReport(fields, createdAt);
        await createReport({ id: reportId, ...fields, ...extra, createdAt });
      } catch (error) {
        // El reporte ya llegó en un intento anterior: se continúa con los pasos que faltan.
        if (isAlreadyUploaded(error)) return;
        throw failureFromError(error);
      }
    },

    async updateReport(reportId, patch) {
      try {
        await updateReport(reportId, patch);
      } catch (error) {
        throw failureFromError(error);
      }
    },

    async deleteReport(reportId) {
      try {
        await deleteReport(reportId);
      } catch (error) {
        throw failureFromError(error);
      }
    },

    async uploadPhoto(path, localUri) {
      let bytes: Uint8Array;
      try {
        bytes = await readPhotoBytes(localUri);
      } catch {
        // La copia local se perdió: reintentar no lo arregla.
        throw new SyncFailure('rejected', 'La foto ya no está en el celular.');
      }
      try {
        await uploadReportPhoto(path, bytes);
      } catch (error) {
        if (isAlreadyUploaded(error)) return;
        throw failureFromError(error);
      }
    },

    async removePhoto(path) {
      try {
        await removeReportPhoto(path);
      } catch (error) {
        throw failureFromError(error);
      }
    },
  };
}

export function createSyncHooks(deps: {
  deleteLocalFile: (uri: string) => Promise<void>;
  onConflict: (reportId: string) => Promise<void>;
}): SyncHooks {
  return {
    now: () => Date.now(),
    isOnline,
    newPhotoPath: (reportId) => photoStoragePath(reportId, Crypto.randomUUID()),
    refreshSession: async () => {
      const { error } = await supabase.auth.refreshSession();
      return error === null;
    },
    onConflict: deps.onConflict,
    deleteLocalFile: deps.deleteLocalFile,
  };
}

/** Trae todos los reportes del servidor, por páginas de 20. */
export async function listAllServerReports(): Promise<Report[]> {
  const pageSize = 20;
  const all: Report[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const page = await listReports({ offset, limit: pageSize });
    all.push(...page);
    if (page.length < pageSize) return all;
  }
}

export async function getServerReport(reportId: string): Promise<Report | null> {
  return getReport(reportId);
}
