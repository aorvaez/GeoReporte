import { useSQLiteContext } from 'expo-sqlite';
import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  bindOwner,
  countOutbox,
  createOutboxStore,
  getOutboxOp,
  listKeptPhotoUris,
  wipeLocalData,
} from '../data/reportStore';
import { deleteKeptPhoto } from '../device/files';
import { isOnline, onOnlineChange } from '../device/network';
import { runSyncCycle } from '../sync/syncService';
import { useSession } from './session';

type SyncValue = {
  /** Hay conexión a internet según el dispositivo. */
  online: boolean;
  /** Hay un envío o una descarga en curso. */
  syncing: boolean;
  /** Envía la cola y descarga los cambios. Sin cuenta no hace nada. */
  requestSync: (options?: { force?: boolean }) => Promise<void>;
  /** Vuelve a intentar un reporte que quedó con error. */
  retryReport: (reportId: string) => Promise<void>;
  /** Avisa cuando termina un ciclo de sincronización. Devuelve la función para dejar de escuchar. */
  subscribeToSync: (listener: () => void) => () => void;
  /** Cambios que todavía no llegaron al servidor, al terminar el último ciclo. */
  pendingCount: number;
  /** Cambios que todavía no llegaron al servidor. */
  countPendingChanges: () => Promise<number>;
  /** Cierra sesión y borra los datos y fotos del celular. */
  signOutAndClear: () => Promise<void>;
};

const SyncContext = createContext<SyncValue | null>(null);

/**
 * Coordina el envío: al abrir la app, al volver la conexión, al volver a primer plano,
 * después de guardar y en los reintentos programados. Solo corre un ciclo a la vez.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const { userId, signOut } = useSession();
  const [online, setOnline] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  // Guarda para qué cuenta ya se borraron los datos del anterior.
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const running = useRef<Promise<void> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listeners = useRef(new Set<() => void>());
  // El temporizador de reintentos llama a la versión más reciente de requestSync.
  const requestRef = useRef<((options?: { force?: boolean }) => Promise<void>) | null>(null);
  const ownerReady = userId === null || readyFor === userId;

  const subscribeToSync = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const requestSync = useCallback(
    async (options: { force?: boolean } = {}) => {
      if (!userId) return;
      if (running.current) {
        await running.current;
        return;
      }

      const job = (async () => {
        setSyncing(true);
        try {
          const outcome = await runSyncCycle(db, options);
          if (retryTimer.current) clearTimeout(retryTimer.current);
          retryTimer.current = null;
          if (outcome.nextRetryAt !== null) {
            const wait = Math.max(0, outcome.nextRetryAt - Date.now());
            retryTimer.current = setTimeout(() => {
              void requestRef.current?.();
            }, wait);
          }
        } catch {
          // Un fallo inesperado no debe romper la app: los cambios siguen en la cola.
        } finally {
          setSyncing(false);
          // Se lee después del ciclo: lo que quedó en la cola, con o sin error.
          await countOutbox(db).then(setPendingCount, () => undefined);
          listeners.current.forEach((listener) => listener());
        }
      })();

      running.current = job;
      await job;
      running.current = null;
    },
    [db, userId],
  );

  useEffect(() => {
    requestRef.current = requestSync;
  }, [requestSync]);

  // Cada cuenta ve solo sus datos: al cambiar de usuario se borra lo del anterior antes de leer.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    bindOwner(db, userId)
      .catch(() => undefined)
      .then(() => {
        if (!active) return;
        setReadyFor(userId);
        void requestSync({ force: true });
      });
    return () => {
      active = false;
    };
  }, [db, userId, requestSync]);

  // Conexión: se consulta al inicio y cada vez que cambia. Al volver, se envía la cola.
  useEffect(() => {
    void isOnline().then(setOnline);
    return onOnlineChange((value) => {
      setOnline(value);
      if (value) void requestSync({ force: true });
    });
  }, [requestSync]);

  // Al volver a primer plano también se intenta el envío.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void requestSync();
    });
    return () => subscription.remove();
  }, [requestSync]);

  useEffect(() => {
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, []);

  const retryReport = useCallback(
    async (reportId: string) => {
      const op = await getOutboxOp(db, reportId);
      if (!op) return;
      const store = createOutboxStore(db);
      await store.save({ ...op, attempts: 0, nextAttemptAt: 0, lastError: null });
      await requestSync({ force: true });
    },
    [db, requestSync],
  );

  const countPendingChanges = useCallback(() => countOutbox(db), [db]);

  const signOutAndClear = useCallback(async () => {
    const photos = await listKeptPhotoUris(db);
    await wipeLocalData(db);
    await Promise.all(photos.map((uri) => deleteKeptPhoto(uri)));
    await signOut();
  }, [db, signOut]);

  const value = useMemo<SyncValue>(
    () => ({
      online,
      syncing,
      requestSync,
      retryReport,
      subscribeToSync,
      pendingCount,
      countPendingChanges,
      signOutAndClear,
    }),
    [online, syncing, pendingCount, requestSync, retryReport, subscribeToSync, countPendingChanges, signOutAndClear],
  );

  // Mientras se cambia de cuenta no se muestra ningún dato local.
  if (!ownerReady) return null;

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncValue {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync debe usarse dentro de SyncProvider');
  }
  return context;
}
