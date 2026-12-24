// Reglas de las fotos según docs/architecture.md y docs/stack.md. Funciones puras.

import type { PhotoChange } from './reportRules';

/** Tamaño máximo de una foto enviada: 500 KB (mvp.md, F3). */
export const PHOTO_MAX_BYTES = 500 * 1024;

/** Lado mayor después de reducir la foto. */
export const PHOTO_MAX_EDGE_PX = 1280;

/** Calidad JPEG de cada intento, de mayor a menor, hasta quedar bajo el límite. */
export const PHOTO_QUALITY_STEPS: readonly number[] = [0.8, 0.65, 0.5, 0.35];

export function isPhotoWithinLimit(bytes: number): boolean {
  return Number.isFinite(bytes) && bytes >= 0 && bytes <= PHOTO_MAX_BYTES;
}

/**
 * Tamaño al que hay que reducir la foto, o null si ya cabe.
 * Solo fija el lado mayor: el otro se calcula para conservar la proporción.
 */
export function photoResizeTarget(width: number, height: number): { width: number } | { height: number } | null {
  if (Math.max(width, height) <= PHOTO_MAX_EDGE_PX) return null;
  return width >= height ? { width: PHOTO_MAX_EDGE_PX } : { height: PHOTO_MAX_EDGE_PX };
}

/**
 * Ruta en Storage: {reportId}/{photoId}.jpg. No incluye al autor, para no revelarlo.
 * Cada foto tiene un nombre nuevo, así nunca se sobrescribe.
 */
export function photoStoragePath(reportId: string, photoId: string): string {
  return `${reportId}/${photoId}.jpg`;
}

/**
 * Ruta que debe quedar en el reporte después de guardar.
 * undefined: no cambia; null: se quita la foto; texto: la ruta nueva.
 */
export function photoPathAfterSave(
  change: PhotoChange,
  currentPath: string | null,
  newPath: string | null,
): string | null | undefined {
  if (change.kind === 'keep') return undefined;
  if (change.kind === 'new') return newPath;
  return currentPath ? null : undefined;
}
