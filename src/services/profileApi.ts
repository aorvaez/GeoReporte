import type { Role } from '../domain/permissions';
import { supabase } from './supabase';

/** Rol del usuario con sesión. RLS solo deja leer el perfil propio. */
export async function getMyRole(): Promise<Role> {
  const { data, error } = await supabase.from('profiles').select('role').maybeSingle();
  if (error) throw error;
  return data?.role === 'inspector' ? 'inspector' : 'resident';
}
