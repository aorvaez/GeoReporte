import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Image } from 'expo-image';
import { Button } from '../../components/Button';
import type { SyncState } from '../../data/reportStore';
import { EmptyState } from '../../components/EmptyState';
import { Screen } from '../../components/Screen';
import { StatusBadge } from '../../components/StatusBadge';
import { canDelete, canEdit, categoryLabel, priorityLabel } from '../../domain/reportRules';
import { usePhotoUrls } from '../../hooks/usePhotoUrls';
import { useSession } from '../../context/session';
import { useSync } from '../../context/sync';
import { weatherLabel } from '../../domain/enrichmentRules';
import { InspectorPanel } from '../../components/InspectorPanel';
import { useReport } from '../../hooks/useReport';
import { useReportMutations } from '../../hooks/useReportMutations';
import { messageForReportError } from '../../services/reportMessages';
import { colors, radius, spacing, typography } from '../../theme';

export default function DetalleReporteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { report, isLoading, error, reload } = useReport(id);
  const { remove } = useReportMutations();
  const photoUrls = usePhotoUrls([report?.photoPath ?? null]);
  const { role } = useSession();
  const { requestSync, retryReport } = useSync();

  if (isLoading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (error || !report) {
    return (
      <Screen>
        <EmptyState
          title="No encontramos este reporte"
          message={error ?? 'Puede que ya no exista.'}
          actionLabel={error ? 'Reintentar' : 'Volver'}
          onAction={error ? reload : () => router.back()}
        />
      </Screen>
    );
  }

  const photoSource = report.localPhotoUri ?? (report.photoPath ? photoUrls[report.photoPath] : null);

  const confirmDelete = () => {
    Alert.alert('¿Eliminar este reporte?', 'No podrás recuperarlo.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await remove(report.id, report.photoPath);
              router.back();
            } catch (caught) {
              Alert.alert('No pudimos eliminarlo', messageForReportError(caught));
            }
          })();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        {photoSource ? (
          <Image
            source={{ uri: photoSource }}
            style={styles.photo}
            contentFit="cover"
            accessibilityLabel={`Foto del reporte ${report.title}`}
          />
        ) : null}
        <Text accessibilityRole="header" style={styles.title}>
          {report.title}
        </Text>
        <StatusBadge status={report.status} />

        <Field label="Categoría" value={categoryLabel(report.category)} />
        <Field label="Prioridad" value={priorityLabel(report.priority)} />
        <Field label="Descripción" value={report.description} />
        <Field
          label="Ubicación"
          value={`${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}${
            report.accuracyM !== null ? ` (±${Math.round(report.accuracyM)} m)` : ''
          }`}
        />
        {report.address ? <Field label="Dirección" value={report.address} /> : null}
        {report.temperatureC !== null && report.weatherCode !== null ? (
          <Field
            label="Clima al registrar"
            value={`${Math.round(report.temperatureC)} °C · ${weatherLabel(report.weatherCode)}`}
          />
        ) : null}
        {report.address || report.weatherCode !== null ? (
          <Text style={styles.attribution}>
            Dirección © OpenStreetMap contributors. Clima: Open-Meteo (CC BY 4.0).
          </Text>
        ) : null}
        <Field label="Creado" value={new Date(report.createdAt).toLocaleString('es')} />
        {report.rejectionReason ? (
          <Field label="Motivo del rechazo" value={report.rejectionReason} />
        ) : null}

        <SyncNotice state={report.syncState} onRetry={() => void retryReport(report.id)} />

        {role === 'inspector' ? (
          <InspectorPanel
            report={report}
            onChanged={() => {
              void requestSync({ force: true }).then(reload);
            }}
          />
        ) : null}

        {canEdit(report) ? (
          <Button
            label="Editar"
            variant="secondary"
            onPress={() => router.push({ pathname: '/reporte/editar/[id]', params: { id: report.id } })}
            style={styles.action}
          />
        ) : null}
        {canDelete(report) ? (
          <Button label="Eliminar" variant="destructive" onPress={confirmDelete} style={styles.action} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

/** Estado de envío del reporte. Solo aparece cuando no está sincronizado (design.md). */
function SyncNotice({ state, onRetry }: { state: SyncState; onRetry: () => void }) {
  if (state === 'synced') return null;

  const messages: Record<Exclude<SyncState, 'synced'>, string> = {
    pending: 'Sin sincronizar. Se enviará cuando haya conexión.',
    error: 'No pudimos enviar este reporte.',
    conflict: 'Un inspector ya revisó este reporte, así que tu edición no se aplicó.',
  };
  const message = messages[state];

  return (
    <View style={styles.notice}>
      <Text accessibilityRole="alert" style={styles.noticeText}>
        {message}
      </Text>
      {state === 'error' ? <Button label="Reintentar" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.card,
  },
  title: {
    ...typography.screenTitle,
    color: colors.ink,
  },
  field: {
    gap: spacing.xs,
  },
  label: {
    ...typography.meta,
    color: colors.muted,
  },
  value: {
    ...typography.body,
    color: colors.ink,
  },
  action: {
    marginTop: spacing.sm,
  },
  attribution: {
    ...typography.meta,
    color: colors.muted,
  },
  notice: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  noticeText: {
    ...typography.meta,
    color: colors.danger,
  },
});
