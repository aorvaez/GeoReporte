import * as Crypto from 'expo-crypto';
import { useCallback } from 'react';

import { readPhotoBytes } from '../device/camera';
import { vibrateSuccess } from '../device/haptics';
import { photoPathAfterSave, photoStoragePath } from '../domain/photoRules';
import { validateDraft, type ReportDraft } from '../domain/reportRules';
import { removeReportPhoto, uploadReportPhoto } from '../services/photoApi';
import { createReport, deleteReport, updateReport } from '../services/reportApi';

export type CreateResult = {
  /** False si el reporte se guardó pero la foto no se pudo subir. */
  photoSaved: boolean;
};

/** Crear, editar y eliminar. Vuelve a validar aunque el formulario ya lo haya hecho. */
export function useReportMutations() {
  const create = useCallback(async (draft: ReportDraft): Promise<CreateResult> => {
    const location = requireValidDraft(draft);
    const id = Crypto.randomUUID();

    // Primero se guarda el reporte y luego la foto: la política de Storage exige que el reporte exista.
    // Si la foto falla, el reporte ya está guardado y no se vuelve a enviar: así no hay duplicados.
    await createReport({
      id,
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      priority: draft.priority,
      latitude: location.latitude,
      longitude: location.longitude,
      accuracyM: location.accuracyM,
      address: draft.address,
      createdAt: new Date().toISOString(),
    });

    let photoSaved = true;
    if (draft.photo.kind === 'new') {
      const path = photoStoragePath(id, Crypto.randomUUID());
      try {
        await uploadReportPhoto(path, await readPhotoBytes(draft.photo.uri));
        await updateReport(id, { photoPath: path });
      } catch {
        photoSaved = false;
        // Si la subida salió bien pero no quedó asociada, se intenta borrar el archivo huérfano.
        await removeReportPhoto(path).catch(() => undefined);
      }
    }

    await vibrateSuccess();
    return { photoSaved };
  }, []);

  /** currentPhotoPath es la foto que el reporte tenía antes de editar. */
  const update = useCallback(async (id: string, draft: ReportDraft, currentPhotoPath: string | null) => {
    const location = requireValidDraft(draft);

    // Si la subida falla, todavía no cambió nada: el autor puede reintentar sin problemas.
    const newPath = draft.photo.kind === 'new' ? photoStoragePath(id, Crypto.randomUUID()) : null;
    if (draft.photo.kind === 'new' && newPath) {
      await uploadReportPhoto(newPath, await readPhotoBytes(draft.photo.uri));
    }

    const photoPath = photoPathAfterSave(draft.photo, currentPhotoPath, newPath);
    try {
      await updateReport(id, {
        title: draft.title.trim(),
        description: draft.description.trim(),
        category: draft.category,
        priority: draft.priority,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracyM: location.accuracyM,
        address: draft.address,
        ...(photoPath !== undefined ? { photoPath } : {}),
      });
    } catch (caught) {
      if (newPath) await removeReportPhoto(newPath).catch(() => undefined);
      throw caught;
    }

    // La foto anterior ya no la usa ningún reporte activo: se borra.
    if (currentPhotoPath && photoPath !== undefined && photoPath !== currentPhotoPath) {
      await removeReportPhoto(currentPhotoPath).catch(() => undefined);
    }

    await vibrateSuccess();
  }, []);

  /** Borra primero el reporte; la foto se borra después porque la base ya no la referencia. */
  const remove = useCallback(async (id: string, photoPath: string | null) => {
    await deleteReport(id);
    if (photoPath) await removeReportPhoto(photoPath).catch(() => undefined);
  }, []);

  return { create, update, remove };
}

function requireValidDraft(draft: ReportDraft) {
  const errors = validateDraft(draft);
  if (Object.keys(errors).length > 0 || !draft.location) {
    throw new Error('El borrador del reporte no es válido.');
  }
  return draft.location;
}
