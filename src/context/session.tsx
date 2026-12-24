import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Role } from '../domain/permissions';
import { getMyRole } from '../services/profileApi';
import { supabase } from '../services/supabase';

const ROLE_KEY = 'georeporte.role';

type SessionValue = {
  /** False hasta leer la sesión guardada; evita mostrar el ingreso por un instante. */
  isReady: boolean;
  isLoggedIn: boolean;
  /** Rol de la cuenta; null sin sesión o mientras se lee. Sin conexión usa el último guardado. */
  role: Role | null;
  /** Id de la cuenta con sesión; null si no hay sesión. */
  userId: string | null;
  /** Correo de la cuenta con la que se trabaja; null si no hay sesión. */
  userEmail: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setReady] = useState(false);
  const [roleState, setRoleState] = useState<{ userId: string; role: Role } | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Lee el rol una vez por usuario. Si no hay conexión, usa el último rol guardado en el dispositivo.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    getMyRole()
      .then((role) => {
        localStorage.setItem(`${ROLE_KEY}.${userId}`, role);
        if (active) setRoleState({ userId, role });
      })
      .catch(() => {
        const saved = localStorage.getItem(`${ROLE_KEY}.${userId}`);
        if (active && (saved === 'resident' || saved === 'inspector')) {
          setRoleState({ userId, role: saved });
        }
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const role = userId && roleState?.userId === userId ? roleState.role : null;

  const value = useMemo<SessionValue>(
    () => ({
      isReady,
      isLoggedIn: session !== null,
      role,
      userId: session?.user.id ?? null,
      userEmail: session?.user.email ?? null,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      signUp: async (email, password) => {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
    }),
    [isReady, session, role],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession debe usarse dentro de SessionProvider');
  }
  return context;
}
