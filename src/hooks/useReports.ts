import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useSync } from '../context/sync';
import { listLocalReports, type LocalReport } from '../data/reportStore';
import { EMPTY_FILTER, type ReportFilter } from '../domain/reportFilters';

export const PAGE_SIZE = 20;

/**
 * Lista de reportes desde SQLite, por páginas y con filtros.
 * Se actualiza al volver a la pantalla, al cambiar un filtro y al terminar cada sincronización.
 */
export function useReports() {
  const db = useSQLiteContext();
  const { requestSync, subscribeToSync } = useSync();
  const [reports, setReports] = useState<LocalReport[]>([]);
  const [filter, setFilterState] = useState<ReportFilter>(EMPTY_FILTER);
  // Las funciones leen el filtro desde aquí para no reconstruirse en cada cambio.
  const filterRef = useRef<ReportFilter>(EMPTY_FILTER);
  const [isLoading, setLoading] = useState(true);
  const [isRefreshing, setRefreshing] = useState(false);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFirstPage = useCallback(
    async (next: ReportFilter = filterRef.current) => {
      try {
        const page = await listLocalReports(db, 0, PAGE_SIZE, next);
        setReports(page);
        setHasMore(page.length === PAGE_SIZE);
        setError(null);
      } catch {
        setError('No pudimos cargar los reportes.');
      } finally {
        setLoading(false);
      }
    },
    [db],
  );

  /** Cambia solo los campos indicados, sobre el filtro vigente, y vuelve a leer la primera página. */
  const updateFilter = useCallback(
    (patch: Partial<ReportFilter>) => {
      const next = { ...filterRef.current, ...patch };
      filterRef.current = next;
      setFilterState(next);
      void loadFirstPage(next);
    },
    [loadFirstPage],
  );

  const resetFilter = useCallback(() => {
    filterRef.current = EMPTY_FILTER;
    setFilterState(EMPTY_FILTER);
    void loadFirstPage(EMPTY_FILTER);
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || isLoading) return;
    setLoadingMore(true);
    try {
      const page = await listLocalReports(db, reports.length, PAGE_SIZE, filterRef.current);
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
    filter,
    updateFilter,
    resetFilter,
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
