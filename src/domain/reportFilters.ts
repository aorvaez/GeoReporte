// Filtros de la lista y conteos del resumen (docs/mvp.md F4 y docs/design.md). Funciones puras.

import { CATEGORIES, STATUSES, type Category, type Status } from './report';

export type ReportFilter = {
  /** Texto que se busca en el título. */
  text: string;
  status: Status | null;
  category: Category | null;
  /** Solo los reportes del usuario con sesión ("Mis reportes"). */
  mineOnly: boolean;
  /** Solo los reportes pendientes ("Pendientes"). */
  pendingOnly: boolean;
};

export const EMPTY_FILTER: ReportFilter = {
  text: '',
  status: null,
  category: null,
  mineOnly: false,
  pendingOnly: false,
};

export function hasActiveFilter(filter: ReportFilter): boolean {
  return (
    filter.text.trim() !== '' ||
    filter.status !== null ||
    filter.category !== null ||
    filter.mineOnly ||
    filter.pendingOnly
  );
}

/** Escapa los comodines de LIKE para que el texto se busque tal cual. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/**
 * Cláusula WHERE y parámetros para SQLite. Los valores van como parámetros, nunca en el texto.
 * Las condiciones fijas (pendiente, mis reportes) no necesitan parámetros.
 */
export function buildFilterSql(filter: ReportFilter): { where: string; params: (string | number)[] } {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  const text = filter.text.trim();
  if (text !== '') {
    clauses.push("title LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(text)}%`);
  }
  if (filter.status !== null) {
    clauses.push('status = ?');
    params.push(filter.status);
  }
  if (filter.category !== null) {
    clauses.push('category = ?');
    params.push(filter.category);
  }
  if (filter.mineOnly) clauses.push('is_mine = 1');
  if (filter.pendingOnly) clauses.push("status = 'pending'");

  return {
    where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

export type ReportSummary = {
  total: number;
  byStatus: Record<Status, number>;
  byCategory: Record<Category, number>;
};

/** Cuenta reportes por estado y categoría. Incluye en cero las opciones sin reportes. */
export function summarizeReports(items: { status: Status; category: Category }[]): ReportSummary {
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<Status, number>;
  const byCategory = Object.fromEntries(CATEGORIES.map((category) => [category, 0])) as Record<Category, number>;

  for (const item of items) {
    byStatus[item.status] += 1;
    byCategory[item.category] += 1;
  }
  return { total: items.length, byStatus, byCategory };
}

/** Largo relativo de una barra del resumen: entre 0 y 1, respecto al valor mayor. */
export function barRatio(count: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(1, count / max);
}
