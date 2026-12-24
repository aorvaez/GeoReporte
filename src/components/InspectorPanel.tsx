import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PRIORITIES, type Priority, type Report, type Status } from '../domain/report';
import { priorityLabel } from '../domain/reportRules';
import { nextStatuses, validateRejectionReason } from '../domain/statusRules';
import { useInspectorActions } from '../hooks/useInspectorActions';
import { messageForInspectorError } from '../services/reportMessages';
import { colors, radius, spacing, typography } from '../theme';
import { Button } from './Button';
import { OptionPicker } from './OptionPicker';

type InspectorPanelProps = {
  report: Report;
  /** Se llama después de un cambio o cuando el servidor muestra un estado distinto: la pantalla recarga. */
  onChanged: () => void;
};

const STATUS_ACTION_LABELS: Partial<Record<Status, string>> = {
  in_review: 'Iniciar revisión',
  in_progress: 'Marcar en proceso',
  resolved: 'Marcar como resuelto',
};

const PRIORITY_OPTIONS = PRIORITIES.map((value) => ({ value, label: priorityLabel(value) }));

// Los errores de Supabase no siempre son instancias de Error: se lee la propiedad message.
function isConflict(caught: unknown): boolean {
  return typeof caught === 'object' && caught !== null && 'message' in caught && caught.message === 'conflict';
}

/** Acciones del inspector sobre un reporte: estado, rechazo con motivo y prioridad. */
export function InspectorPanel({ report, onChanged }: InspectorPanelProps) {
  const { changeStatus, changePriority } = useInspectorActions();
  const options = nextStatuses(report.status);
  const advanceTo = options.filter((status) => status !== 'rejected');
  const canReject = options.includes('rejected');

  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  // null: se muestra la prioridad del reporte; un valor distinto es una corrección sin guardar.
  const [draftPriority, setDraftPriority] = useState<Priority | null>(null);

  const shownPriority = draftPriority ?? report.priority;

  const run = (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    action()
      .then(() => {
        setRejecting(false);
        setReason('');
        setDraftPriority(null);
        onChanged();
      })
      .catch((caught: unknown) => {
        setError(messageForInspectorError(caught));
        // Si otro inspector cambió el reporte, se recarga para mostrar el estado actual.
        if (isConflict(caught)) onChanged();
      })
      .finally(() => setBusy(false));
  };

  const advance = (status: Status) => {
    run(() => changeStatus(report.id, report.status, status));
  };

  const confirmReject = () => {
    const problem = validateRejectionReason(reason);
    if (problem) {
      setError(problem);
      return;
    }
    run(() => changeStatus(report.id, report.status, 'rejected', reason.trim()));
  };

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.heading}>
        Gestión del inspector
      </Text>

      {advanceTo.map((status) => (
        <Button
          key={status}
          label={STATUS_ACTION_LABELS[status] ?? status}
          onPress={() => advance(status)}
          disabled={isBusy}
        />
      ))}

      {canReject && !isRejecting ? (
        <Button label="Rechazar" variant="secondary" onPress={() => setRejecting(true)} disabled={isBusy} />
      ) : null}

      {isRejecting ? (
        <View style={styles.rejectBox}>
          <Text style={styles.label}>Motivo del rechazo</Text>
          <TextInput
            accessibilityLabel="Motivo del rechazo"
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={500}
            placeholder="Por ejemplo: duplicado de otro reporte"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Button label="Confirmar rechazo" variant="destructive" onPress={confirmReject} disabled={isBusy} />
          <Button
            label="Cancelar"
            variant="secondary"
            onPress={() => {
              setRejecting(false);
              setError(null);
            }}
            disabled={isBusy}
          />
        </View>
      ) : null}

      <OptionPicker
        label="Prioridad"
        options={PRIORITY_OPTIONS}
        value={shownPriority}
        onChange={setDraftPriority}
      />
      <Button
        label="Guardar prioridad"
        variant="secondary"
        onPress={() => run(() => changePriority(report.id, shownPriority))}
        disabled={isBusy || shownPriority === report.priority}
      />

      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  heading: {
    ...typography.cardTitle,
    color: colors.ink,
  },
  label: {
    ...typography.meta,
    color: colors.ink,
  },
  rejectBox: {
    gap: spacing.sm,
  },
  input: {
    ...typography.body,
    minHeight: 96,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    textAlignVertical: 'top',
    color: colors.ink,
  },
  error: {
    ...typography.meta,
    color: colors.danger,
  },
});
