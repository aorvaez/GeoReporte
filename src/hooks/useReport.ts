import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Report } from '../domain/report';
import { getReport } from '../services/reportApi';

/** Un reporte por id, leído cada vez que la pantalla gana foco. */
export function useReport(id: string) {
  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setReport(await getReport(id));
    } catch {
      setError('No pudimos cargar este reporte.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { report, isLoading, error, reload: load };
}
