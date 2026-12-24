// Clima de la hora en que se registró el reporte, con Open-Meteo (docs/stack.md).
import { pickHourlyWeather, hourKeyUtc, type WeatherReading } from '../domain/enrichmentRules';
import { getConfig } from './appConfig';

const TIMEOUT_MS = 15_000;

/** Devuelve null si el servicio falla o no tiene esa hora: el reporte se guarda igual. */
export async function fetchWeatherAt(latitude: number, longitude: number, createdAt: string): Promise<WeatherReading | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const day = createdAt.slice(0, 10);
    const base = await getConfig('open_meteo_url');
    const url =
      `${base}/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&hourly=temperature_2m,weather_code&start_date=${day}&end_date=${day}&timezone=UTC`;
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
    if (!response.ok) return null;
    const body = (await response.json()) as { hourly?: Parameters<typeof pickHourlyWeather>[0] };
    if (!body.hourly) return null;
    return pickHourlyWeather(body.hourly, hourKeyUtc(createdAt));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
