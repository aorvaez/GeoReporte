import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { useSync } from '../context/sync';
import { listLocalReports, type LocalReport } from '../data/reportStore';

export const PAGE_SIZE = 20;

/** Lista de reportes desde SQLite, por páginas. Se actualiza al volver a la pantalla y al sincronizar. */
export function useReports() {
  const db = useSQLiteContext();
  const { requestSync, subscribeToSync } = useSync();
  const [reports, setReports] = useState<LocalReport[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [isRefreshing, setRefreshing] = useState(false);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFirstPage = useCallback(async () => {
    try {
      const page = await listLocalReports(db, 0, PAGE_SIZE);
      setReports(page);
      setHasMore(page.length === PAGE_SIZE);
      setError(null);
    } catch {
      setError('No pudimos cargar los reportes.');
    } finally {
      setLoading(false);
    }
  }, [db]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || isLoading) return;
    setLoadingMore(true);
    try {
      const page = await listLocalReports(db, reports.length, PAGE_SIZE);
      setReports((previous) => [...previous, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch {
      setError('No pudimos cargar más reportes.');
    } finally {
      setLoadingMore(false);
    }
  }, [db, hasMore, isLoading, isLoadingMore, reports.length]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await requestSync({ force: true });
    await loadFirstPage();
    setRefreshing(false);
  }, [loadFirstPage, requestSync]);

  useFocusEffect(
    useCallback(() => {
      void loadFirstPage();
    }, [loadFirstPage]),
  );

  // Cuando termina un ciclo de sincronización, la lista se relee con los cambios del servidor.
  useEffect(() => subscribeToSync(() => void loadFirstPage()), [subscribeToSync, loadFirstPage]);

  return {
    reports,
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore,
    error,
    refresh,
    reload: loadFirstPage,
    loadMore,
  };
}
