import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Image } from 'expo-image';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Screen } from '../../components/Screen';
import { StatusBadge } from '../../components/StatusBadge';
import { canDelete, canEdit, categoryLabel, priorityLabel } from '../../domain/reportRules';
import { usePhotoUrls } from '../../hooks/usePhotoUrls';
import { useSession } from '../../context/session';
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
        {report.photoPath && photoUrls[report.photoPath] ? (
          <Image
            source={{ uri: photoUrls[report.photoPath] }}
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
        <Field label="Creado" value={new Date(report.createdAt).toLocaleString('es')} />
        {report.rejectionReason ? (
          <Field label="Motivo del rechazo" value={report.rejectionReason} />
        ) : null}

        {role === 'inspector' ? <InspectorPanel report={report} onChanged={reload} /> : null}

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
});
