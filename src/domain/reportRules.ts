// Reglas de negocio de docs/domain.md. Funciones puras: sin React ni Supabase.

import type { Category, Priority, Report, Status } from './report';

/**
 * Qué hacer con la foto al guardar.
 * - none: sin foto (en edición, quita la que había).
 * - keep: se conserva la foto que ya tenía el reporte.
 * - new: se sube una foto nueva desde el celular.
 */
export type PhotoChange = { kind: 'none' } | { kind: 'keep' } | { kind: 'new'; uri: string };

export type ReportDraft = {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  /** Dirección escrita y elegida por el autor; null si la ubicación viene del GPS. */
  address: string | null;
  /** Null si todavía no hay ubicación: el reporte no se puede guardar. */
  location: { latitude: number; longitude: number; accuracyM: number | null } | null;
  /** La foto es opcional (domain.md, regla 10). */
  photo: PhotoChange;
};

export type DraftErrors = Partial<Record<'title' | 'description' | 'location', string>>;

const TITLE_MAX = 80;
const DESCRIPTION_MAX = 500;

export function validateDraft(draft: ReportDraft): DraftErrors {
  const errors: DraftErrors = {};
  const title = draft.title.trim();
  const description = draft.description.trim();

  if (title.length === 0) {
    errors.title = 'Escribe un título.';
  } else if (title.length > TITLE_MAX) {
    errors.title = `El título no puede pasar de ${TITLE_MAX} caracteres.`;
  }

  if (description.length === 0) {
    errors.description = 'Describe el problema.';
  } else if (description.length > DESCRIPTION_MAX) {
    errors.description = `La descripción no puede pasar de ${DESCRIPTION_MAX} caracteres.`;
  }

  if (!draft.location) {
    errors.location = 'Falta la ubicación. Intenta de nuevo o escribe la dirección.';
  } else {
    const { latitude, longitude } = draft.location;
    const inRange =
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180;
    if (!inRange) {
      errors.location = 'La ubicación no es válida.';
    }
  }

  return errors;
}

/** El autor edita o elimina solo sus reportes que siguen pendientes. */
export function canEdit(report: Report): boolean {
  return report.isMine && report.status === 'pending';
}

export function canDelete(report: Report): boolean {
  return canEdit(report);
}

const CATEGORY_LABELS: Record<Category, string> = {
  pothole: 'Bache en calzada',
  streetlight: 'Luminaria apagada',
  dump: 'Microbasural',
  signage: 'Señalética dañada',
  water_leak: 'Fuga de agua',
};

const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

const STATUS_LABELS: Record<Status, string> = {
  pending: 'Pendiente',
  in_review: 'En revisión',
  in_progress: 'En proceso',
  resolved: 'Resuelto',
  rejected: 'Rechazado',
};

export const categoryLabel = (value: Category): string => CATEGORY_LABELS[value];
export const priorityLabel = (value: Priority): string => PRIORITY_LABELS[value];
export const statusLabel = (value: Status): string => STATUS_LABELS[value];
