import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Report } from '../domain/report';
import { listReports } from '../services/reportApi';

export const PAGE_SIZE = 20;

/** Lista de reportes por páginas. Se recarga al volver a la pantalla. */
export function useReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [isRefreshing, setRefreshing] = useState(false);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFirstPage = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    setError(null);
    try {
      const page = await listReports({ offset: 0, limit: PAGE_SIZE });
      setReports(page);
      setHasMore(page.length === PAGE_SIZE);
    } catch {
      setError('No pudimos cargar los reportes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || isLoading) return;
    setLoadingMore(true);
    try {
      const page = await listReports({ offset: reports.length, limit: PAGE_SIZE });
      setReports((previous) => [...previous, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch {
      setError('No pudimos cargar más reportes.');
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, isLoading, isLoadingMore, reports.length]);

  useFocusEffect(
    useCallback(() => {
      void loadFirstPage('silent');
    }, [loadFirstPage]),
  );

  return {
    reports,
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore,
    error,
    refresh: () => loadFirstPage('refresh'),
    reload: () => loadFirstPage('initial'),
    loadMore,
  };
}
