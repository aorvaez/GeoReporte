// Mensajes en español para errores de reportes (design.md: Mensajes).

import { ReportConflictError } from './reportApi';

export function messageForReportError(error: unknown): string {
  if (error instanceof ReportConflictError) {
    return 'Este reporte ya no se puede modificar porque un inspector ya lo revisó.';
  }
  if (error instanceof TypeError) {
    return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
  }
  return 'No pudimos guardar el reporte. Intenta de nuevo.';
}

/** Errores que devuelve la base al cambiar estado o prioridad (mensajes de las funciones SQL). */
export function messageForInspectorError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'message' in error ? String(error.message) : '';

  if (code === 'conflict') {
    return 'Este reporte cambió mientras lo revisabas. Lo actualizamos para que veas el estado actual.';
  }
  if (code === 'forbidden') return 'Tu cuenta no puede hacer este cambio.';
  if (code === 'not_found') return 'Este reporte ya no existe.';
  if (code === 'invalid_transition') return 'Ese cambio de estado no está permitido.';
  if (code === 'reason_required') return 'Escribe el motivo del rechazo.';
  if (code === 'reason_too_long') return 'El motivo es demasiado largo.';
  if (code === 'invalid_priority') return 'Esa prioridad no existe.';
  if (error instanceof TypeError) {
    return 'Sin conexión. Los cambios de estado necesitan internet.';
  }
  return 'No pudimos guardar el cambio. Intenta de nuevo.';
}
