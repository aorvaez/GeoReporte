import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { useSync } from '../context/sync';
import { getLocalReport, type LocalReport } from '../data/reportStore';

/** Un reporte por id, leído de SQLite al ganar foco y al terminar cada sincronización. */
export function useReport(id: string) {
  const db = useSQLiteContext();
  const { subscribeToSync } = useSync();
  const [report, setReport] = useState<LocalReport | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setReport(await getLocalReport(db, id));
      setError(null);
    } catch {
      setError('No pudimos cargar este reporte.');
    } finally {
      setLoading(false);
    }
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => subscribeToSync(() => void load()), [subscribeToSync, load]);

  return { report, isLoading, error, reload: load };
}
