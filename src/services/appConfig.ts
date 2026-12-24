// Valores de app_config (URLs de servicios externos). Se leen una vez por sesión de la app.
import { supabase } from './supabase';

export type ConfigKey = 'nominatim_url' | 'open_meteo_url';

const cache = new Map<ConfigKey, string>();

export async function getConfig(key: ConfigKey): Promise<string> {
  const cached = cache.get(key);
  if (cached) return cached;

  const { data, error } = await supabase.from('app_config').select('value').eq('key', key).single();
  if (error) throw error;

  const value = (data as { value: string }).value;
  cache.set(key, value);
  return value;
}
