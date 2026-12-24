import { useEffect, useMemo, useState } from 'react';

import { createPhotoUrls, PHOTO_URL_SECONDS } from '../services/photoApi';

/** Renovar antes de vencer para que una imagen en pantalla no se corte. */
const REFRESH_AFTER_MS = (PHOTO_URL_SECONDS - 10 * 60) * 1000;

type CachedUrl = { url: string; expiresAt: number };

// Caché compartida entre pantallas: evita pedir de nuevo las mismas fotos al volver a la lista.
const cache = new Map<string, CachedUrl>();

/**
 * Devuelve un mapa ruta → enlace temporal para las fotos indicadas.
 * Las rutas sin foto o que no se pudieron firmar quedan fuera: la tarjeta muestra un marcador.
 */
export function usePhotoUrls(paths: readonly (string | null)[]): Record<string, string> {
  const [version, setVersion] = useState(0);
  const key = [...new Set(paths.filter((path): path is string => Boolean(path)))].sort().join('|');

  // Se lee la caché al renderizar: no hace falta guardar una copia en estado.
  // Un enlace vencido sigue visible hasta que el efecto pida uno nuevo: no hay corte en pantalla.
  const urls = useMemo(() => {
    const found: Record<string, string> = {};
    for (const path of key ? key.split('|') : []) {
      const cached = cache.get(path);
      if (cached) found[path] = cached.url;
    }
    return found;
    // version cambia cuando llegan enlaces nuevos a la caché.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  useEffect(() => {
    let active = true;
    const now = Date.now();
    const missing = (key ? key.split('|') : []).filter((path) => {
      const cached = cache.get(path);
      return !cached || cached.expiresAt <= now;
    });

    if (missing.length > 0) {
      createPhotoUrls(missing)
        .then((found) => {
          for (const [path, url] of Object.entries(found)) {
            cache.set(path, { url, expiresAt: Date.now() + REFRESH_AFTER_MS });
          }
          if (active) setVersion((current) => current + 1);
        })
        .catch(() => {
          // Sin enlaces, la tarjeta sigue mostrando el marcador en lugar de la foto.
        });
    }

    return () => {
      active = false;
    };
  }, [key]);

  return urls;
}
