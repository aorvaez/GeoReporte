// Permisos por rol según docs/domain.md. Funciones puras: sin React ni Supabase.
// El servidor vuelve a comprobar cada acción (función change_report_status y similares).

export const ROLES = ['resident', 'inspector'] as const;
export type Role = (typeof ROLES)[number];

/** Solo el inspector cambia el estado de cualquier reporte. */
export function canChangeStatus(role: Role): boolean {
  return role === 'inspector';
}

/** Solo el inspector corrige la prioridad de cualquier reporte. */
export function canChangePriority(role: Role): boolean {
  return role === 'inspector';
}
