import { supabase } from './supabase';

/** Bucket privado: la app solo ve fotos con enlaces temporales (architecture.md). */
export const PHOTO_BUCKET = 'report-photos';

/** Un enlace dura una hora; la caché de la app lo renueva antes de vencer. */
export const PHOTO_URL_SECONDS = 60 * 60;

/** Sube una foto ya comprimida. Nunca sobrescribe: cada foto tiene un nombre nuevo. */
export async function uploadReportPhoto(path: string, bytes: Uint8Array): Promise<void> {
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, bytes, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
}

/** Enlaces temporales para mostrar fotos. Devuelve solo las rutas que el servidor pudo firmar. */
export async function createPhotoUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};

  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, PHOTO_URL_SECONDS);
  if (error) throw error;

  const urls: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
  }
  return urls;
}

/** Borra una foto. La base solo lo permite si ningún reporte activo la usa. */
export async function removeReportPhoto(path: string): Promise<void> {
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  if (error) throw error;
}
