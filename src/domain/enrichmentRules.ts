/** Partes de una dirección tal como las devuelve Nominatim (campo `address`). */
export type AddressParts = {
  road?: string;
  house_number?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  [key: string]: string | undefined;
};

/**
 * Arma una dirección legible: "Calle número, comuna".
 * Devuelve null si no hay ni calle ni comuna.
 */
export function addressFromParts(parts: AddressParts): string | null {
  const street = [parts.road, parts.house_number].filter(Boolean).join(' ');
  const locality = parts.city ?? parts.town ?? parts.village ?? parts.municipality;
  const text = [street, locality].filter(Boolean).join(', ');
  return text.length > 0 ? text : null;
}

/** Hora UTC a la que se redondea el pronóstico: "YYYY-MM-DDTHH:00". */
export function hourKeyUtc(isoTimestamp: string): string {
  return `${isoTimestamp.slice(0, 13)}:00`;
}

const WEATHER_LABELS: Record<number, string> = {
  0: 'Despejado',
  1: 'Mayormente despejado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Niebla',
  48: 'Niebla con escarcha',
  51: 'Llovizna leve',
  53: 'Llovizna moderada',
  55: 'Llovizna intensa',
  61: 'Lluvia leve',
  63: 'Lluvia moderada',
  65: 'Lluvia intensa',
  71: 'Nieve leve',
  73: 'Nieve moderada',
  75: 'Nieve intensa',
  80: 'Chubascos leves',
  81: 'Chubascos moderados',
  82: 'Chubascos fuertes',
  95: 'Tormenta',
  96: 'Tormenta con granizo leve',
  99: 'Tormenta con granizo fuerte',
};

/** Texto en español para un código WMO de Open-Meteo. */
export function weatherLabel(code: number): string {
  return WEATHER_LABELS[code] ?? 'Condición desconocida';
}

/** Bloque "hourly" de la respuesta de Open-Meteo, pedido con timezone=UTC. */
export type HourlyWeather = {
  time: string[];
  temperature_2m: (number | null)[];
  weather_code: (number | null)[];
};

export type WeatherReading = { temperatureC: number; weatherCode: number };

/** Clima de la hora indicada, o null si el pronóstico no la trae completa. */
export function pickHourlyWeather(hourly: HourlyWeather, hourKey: string): WeatherReading | null {
  const index = hourly.time.indexOf(hourKey);
  if (index === -1) return null;

  const temperatureC = hourly.temperature_2m[index];
  const weatherCode = hourly.weather_code[index];
  if (temperatureC == null || weatherCode == null) return null;

  return { temperatureC, weatherCode };
}
