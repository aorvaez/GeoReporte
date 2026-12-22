// Búsqueda de dirección con OpenStreetMap Nominatim (docs/stack.md).
// Reglas de su política: una búsqueda por pulsación, nunca mientras se escribe, e identificar la app.

export type AddressCandidate = {
  displayName: string;
  latitude: number;
  longitude: number;
};

type RawResult = { display_name: string; lat: string; lon: string };

const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const SEARCH_TIMEOUT_MS = 15_000;
const APP_IDENTIFICATION = 'GeoReporte/0.1 (proyecto academico, IF206IINF)';

/** Convierte la respuesta de Nominatim y descarta resultados sin coordenadas válidas. */
export function parseCandidates(raw: RawResult[]): AddressCandidate[] {
  return raw
    .map((result) => ({
      displayName: result.display_name,
      latitude: Number(result.lat),
      longitude: Number(result.lon),
    }))
    .filter((candidate) => Number.isFinite(candidate.latitude) && Number.isFinite(candidate.longitude));
}

export async function searchAddress(query: string): Promise<AddressCandidate[]> {
  const url = `${NOMINATIM_SEARCH_URL}?q=${encodeURIComponent(query.trim())}&format=jsonv2&limit=5`;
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
    return parseCandidates((await response.json()) as RawResult[]);
  } finally {
    clearTimeout(timer);
  }
}
