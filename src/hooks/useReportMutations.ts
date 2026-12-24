import * as Crypto from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useSync } from '../context/sync';
import { buildNewRow, commitLocalChange, fieldsFromDraft } from '../data/localChanges';
import { getLocalReport } from '../data/reportStore';
import { deleteKeptPhoto, keepPhoto } from '../device/files';
import { vibrateSuccess } from '../device/haptics';
import { validateDraft, type ReportDraft } from '../domain/reportRules';

/**
 * Crear, editar y eliminar. Todo se guarda primero en el celular y se envía después:
 * crear un reporte no necesita conexión (domain.md, regla 7).
 */
export function useReportMutations() {
  const db = useSQLiteContext();
  const { requestSync } = useSync();

  const create = useCallback(
    async (draft: ReportDraft) => {
      const fields = requireValidFields(draft);
      const id = Crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const photoUri = draft.photo.kind === 'new' ? await keepPhoto(draft.photo.uri) : null;

      await commitLocalChange(
        db,
        id,
        { kind: 'create', fields, photoLocalUri: photoUri, createdAt },
        buildNewRow(id, fields, createdAt, photoUri),
      );
      await vibrateSuccess();
      void requestSync();
    },
    [db, requestSync],
  );

  /** currentPhotoPath es la foto que el reporte tiene en el servidor antes de editar. */
  const update = useCallback(
    async (id: string, draft: ReportDraft, currentPhotoPath: string | null) => {
      const fields = requireValidFields(draft);
      const current = await getLocalReport(db, id);
      if (!current) throw new Error('El reporte ya no existe en el celular.');

      const newPhotoUri = draft.photo.kind === 'new' ? await keepPhoto(draft.photo.uri) : null;
      const removePhoto = draft.photo.kind === 'none';

      const nextPhotoPath = removePhoto ? null : current.photoPath;
      const nextLocalPhoto = newPhotoUri ?? (removePhoto ? null : current.localPhotoUri);

      const discard = await commitLocalChange(
        db,
        id,
        {
          kind: 'update',
          fields,
          photoLocalUri: newPhotoUri,
          removePhoto,
          oldPhotoPath: currentPhotoPath,
        },
        {
          ...current,
          ...fields,
          accuracyM: fields.accuracyM,
          photoPath: nextPhotoPath,
          localPhotoUri: nextLocalPhoto,
          syncState: 'pending',
          updatedAt: new Date().toISOString(),
        },
      );

      if (discard) await deleteKeptPhoto(discard);
      await vibrateSuccess();
      void requestSync();
    },
    [db, requestSync],
  );

  const remove = useCallback(
    async (id: string, currentPhotoPath: string | null) => {
      const discard = await commitLocalChange(db, id, { kind: 'delete', currentPhotoPath }, null);
      if (discard) await deleteKeptPhoto(discard);
      void requestSync();
    },
    [db, requestSync],
  );

  return { create, update, remove };
}

function requireValidFields(draft: ReportDraft) {
  const errors = validateDraft(draft);
  const fields = fieldsFromDraft(draft);
  if (Object.keys(errors).length > 0 || !fields) {
    throw new Error('El borrador del reporte no es válido.');
  }
  return fields;
}
