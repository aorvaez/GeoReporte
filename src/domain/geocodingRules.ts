// Reglas puras para interpretar respuestas de Nominatim (docs/stack.md). Sin red.

export type AddressCandidate = {
  displayName: string;
  latitude: number;
  longitude: number;
};

export type RawNominatimResult = { display_name: string; lat: string; lon: string };

/** Convierte la respuesta de Nominatim y descarta resultados sin coordenadas válidas. */
export function parseCandidates(raw: RawNominatimResult[]): AddressCandidate[] {
  return raw
    .map((result) => ({
      displayName: result.display_name,
      latitude: Number(result.lat),
      longitude: Number(result.lon),
    }))
    .filter((candidate) => Number.isFinite(candidate.latitude) && Number.isFinite(candidate.longitude));
}
