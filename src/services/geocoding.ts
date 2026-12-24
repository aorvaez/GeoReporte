// Búsqueda de dirección con OpenStreetMap Nominatim (docs/stack.md).
// Reglas de su política: una búsqueda por pulsación, nunca mientras se escribe, e identificar la app.
import { addressFromParts, type AddressParts } from '../domain/enrichmentRules';
import { parseCandidates, type AddressCandidate, type RawNominatimResult } from '../domain/geocodingRules';
import { getConfig } from './appConfig';

export type { AddressCandidate };

const SEARCH_TIMEOUT_MS = 15_000;
const APP_IDENTIFICATION = 'GeoReporte/0.1 (proyecto academico, IF206IINF)';
// Política de Nominatim: como máximo una solicitud por segundo, contando búsquedas e inversas.
const MIN_INTERVAL_MS = 1_000;
let nextAllowedAt = 0;

/** Espera el turno de Nominatim. Las solicitudes se encadenan para que no se junten. */
async function waitForNominatimTurn(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, nextAllowedAt - now);
  nextAllowedAt = Math.max(now, nextAllowedAt) + MIN_INTERVAL_MS;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}

export async function searchAddress(query: string): Promise<AddressCandidate[]> {
  const base = await getConfig('nominatim_url');
  await waitForNominatimTurn();
  const url = `${base}/search?q=${encodeURIComponent(query.trim())}&format=jsonv2&limit=5`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'es',
        'User-Agent': APP_IDENTIFICATION,
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Nominatim respondió ${response.status}`);
    }
    return parseCandidates((await response.json()) as RawNominatimResult[]);
  } finally {
    clearTimeout(timer);
  }
}

/** Dirección legible de unas coordenadas (GPS). Devuelve null si no hay dirección para ese punto. */
export async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
  const base = await getConfig('nominatim_url');
  await waitForNominatimTurn();
  const url = `${base}/reverse?lat=${latitude}&lon=${longitude}&format=jsonv2&addressdetails=1&accept-language=es`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': APP_IDENTIFICATION },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Nominatim respondió ${response.status}`);
    const body = (await response.json()) as { address?: AddressParts };
    return body.address ? addressFromParts(body.address) : null;
  } finally {
    clearTimeout(timer);
  }
}
