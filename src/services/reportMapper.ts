// Conversión entre las filas de Supabase (snake_case) y el dominio (camelCase).
// Sin dependencias de red: se prueba con datos de ejemplo.

import type { Category, NewReport, Priority, Report, ReportEdit, Status } from '../domain/report';

/** Fila de la vista reports_view, tal como la devuelve Supabase. */
export type ReportRow = {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  address: string | null;
  temperature_c: number | null;
  weather_code: number | null;
  photo_path: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
};

export function toReport(row: ReportRow): Report {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracyM: row.accuracy_m,
    address: row.address,
    temperatureC: row.temperature_c,
    weatherCode: row.weather_code,
    photoPath: row.photo_path,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isMine: row.is_mine,
  };
}

/** Fila para insertar en la tabla reports. El autor lo asigna el servidor. */
export function toInsertRow(report: NewReport) {
  return {
    id: report.id,
    title: report.title,
    description: report.description,
    category: report.category,
    priority: report.priority,
    latitude: report.latitude,
    longitude: report.longitude,
    accuracy_m: report.accuracyM ?? null,
    address: report.address ?? null,
    temperature_c: report.temperatureC ?? null,
    weather_code: report.weatherCode ?? null,
    photo_path: report.photoPath ?? null,
    created_at: report.createdAt,
  };
}

/** Solo las columnas que el autor puede cambiar. Así no se envía nada que la base rechazaría. */
export function toUpdateRow(edit: ReportEdit) {
  const row: Record<string, unknown> = {};
  if (edit.title !== undefined) row.title = edit.title;
  if (edit.description !== undefined) row.description = edit.description;
  if (edit.category !== undefined) row.category = edit.category;
  if (edit.priority !== undefined) row.priority = edit.priority;
  if (edit.latitude !== undefined) row.latitude = edit.latitude;
  if (edit.longitude !== undefined) row.longitude = edit.longitude;
  if (edit.accuracyM !== undefined) row.accuracy_m = edit.accuracyM;
  if (edit.address !== undefined) row.address = edit.address;
  if (edit.temperatureC !== undefined) row.temperature_c = edit.temperatureC;
  if (edit.weatherCode !== undefined) row.weather_code = edit.weatherCode;
  if (edit.photoPath !== undefined) row.photo_path = edit.photoPath;
  return row;
}
