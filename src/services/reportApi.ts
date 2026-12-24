import type { NewReport, Priority, Report, ReportEdit, Status } from '../domain/report';
import { supabase } from './supabase';
import { toInsertRow, toReport, toUpdateRow, type ReportRow } from './reportMapper';

/** La fila no existe o ya no está pendiente: el servidor no aplicó el cambio. */
export class ReportConflictError extends Error {
  constructor(message = 'El reporte ya no puede modificarse') {
    super(message);
    this.name = 'ReportConflictError';
  }
}

/** Lista todos los reportes, del más reciente al más antiguo, por páginas. */
export async function listReports({ offset = 0, limit = 20 } = {}): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports_view')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return (data as ReportRow[]).map(toReport);
}

export async function getReport(id: string): Promise<Report | null> {
  const { data, error } = await supabase
    .from('reports_view')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ? toReport(data as ReportRow) : null;
}

export async function createReport(report: NewReport): Promise<void> {
  const { error } = await supabase.from('reports').insert(toInsertRow(report));
  if (error) throw error;
}

/** Edita un reporte propio. Lanza ReportConflictError si ya no está pendiente. */
export async function updateReport(id: string, edit: ReportEdit): Promise<void> {
  const { data, error } = await supabase
    .from('reports')
    .update(toUpdateRow(edit))
    .eq('id', id)
    .select('id');

  if (error) throw error;
  if (!data || data.length === 0) throw new ReportConflictError();
}

/** Elimina un reporte propio. Lanza ReportConflictError si ya no está pendiente. */
export async function deleteReport(id: string): Promise<void> {
  const { data, error } = await supabase.from('reports').delete().eq('id', id).select('id');

  if (error) throw error;
  if (!data || data.length === 0) throw new ReportConflictError();
}

/**
 * Cambia el estado. El servidor rechaza el cambio si el reporte ya no está en expectedStatus
 * (otro inspector lo cambió antes) y si la transición no está en el diagrama.
 */
export async function changeReportStatus(
  id: string,
  expectedStatus: Status,
  newStatus: Status,
  rejectionReason: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('change_report_status', {
    p_report_id: id,
    p_expected_status: expectedStatus,
    p_new_status: newStatus,
    p_reason: rejectionReason,
  });
  if (error) throw error;
}

/** Corrige la prioridad de cualquier reporte. Solo el inspector puede hacerlo. */
export async function changeReportPriority(id: string, priority: Priority): Promise<void> {
  const { error } = await supabase.rpc('change_report_priority', {
    p_report_id: id,
    p_priority: priority,
  });
  if (error) throw error;
}
