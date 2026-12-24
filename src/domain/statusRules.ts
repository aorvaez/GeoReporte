// Diagrama de estados de docs/domain.md. Funciones puras: sin React ni Supabase.
// La función change_report_status de la base aplica las mismas transiciones.

import type { Status } from './report';

export const STATUS_TRANSITIONS: Record<Status, readonly Status[]> = {
  pending: ['in_review', 'rejected'],
  in_review: ['in_progress', 'rejected'],
  in_progress: ['resolved'],
  resolved: [],
  rejected: [],
};

export const REJECTION_REASON_MAX = 500;

export function nextStatuses(status: Status): readonly Status[] {
  return STATUS_TRANSITIONS[status];
}

export function isAllowedTransition(from: Status, to: Status): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

/** Rechazar exige un motivo (domain.md, regla 4). Devuelve el mensaje de error o null. */
export function validateRejectionReason(reason: string): string | null {
  const text = reason.trim();
  if (text.length === 0) return 'Escribe el motivo del rechazo.';
  if (text.length > REJECTION_REASON_MAX) {
    return `El motivo no puede pasar de ${REJECTION_REASON_MAX} caracteres.`;
  }
  return null;
}
