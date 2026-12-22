import * as Crypto from 'expo-crypto';
import { useCallback } from 'react';

import { validateDraft, type ReportDraft } from '../domain/reportRules';
import { createReport, deleteReport, updateReport } from '../services/reportApi';

/** Crear, editar y eliminar. Vuelve a validar aunque el formulario ya lo haya hecho. */
export function useReportMutations() {
  const create = useCallback(async (draft: ReportDraft) => {
    const location = requireValidDraft(draft);
    await createReport({
      id: Crypto.randomUUID(),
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
  }, []);

  const update = useCallback(async (id: string, draft: ReportDraft) => {
    const location = requireValidDraft(draft);
    await updateReport(id, {
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      priority: draft.priority,
      latitude: location.latitude,
      longitude: location.longitude,
      accuracyM: location.accuracyM,
      address: draft.address,
    });
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteReport(id);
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
