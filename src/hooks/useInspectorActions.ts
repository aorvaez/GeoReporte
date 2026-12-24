import { useCallback } from 'react';

import type { Priority, Status } from '../domain/report';
import { changeReportPriority, changeReportStatus } from '../services/reportApi';

/** Acciones de inspector. El servidor vuelve a comprobar el rol y las transiciones. */
export function useInspectorActions() {
  const changeStatus = useCallback(
    (id: string, expectedStatus: Status, newStatus: Status, rejectionReason: string | null = null) =>
      changeReportStatus(id, expectedStatus, newStatus, rejectionReason),
    [],
  );

  const changePriority = useCallback((id: string, priority: Priority) => changeReportPriority(id, priority), []);

  return { changeStatus, changePriority };
}
