import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type SessionValue = {
  isLoggedIn: boolean;
  signIn: () => void;
  signOut: () => void;
};

/**
 * Sesión provisoria del paso 1 del MVP: solo cambia un booleano.
 * En el paso 4 se reemplaza por Supabase Auth sin cambiar las pantallas.
 */
const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setLoggedIn] = useState(false);

  const value = useMemo<SessionValue>(
    () => ({
      isLoggedIn,
      signIn: () => setLoggedIn(true),
      signOut: () => setLoggedIn(false),
    }),
    [isLoggedIn],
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
