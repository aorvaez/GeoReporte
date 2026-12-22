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
