import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';

import { EmptyState } from '../../../components/EmptyState';
import { ReportForm } from '../../../components/ReportForm';
import { Screen } from '../../../components/Screen';
import { canEdit, type ReportDraft } from '../../../domain/reportRules';
import { useReport } from '../../../hooks/useReport';
import { usePhotoUrls } from '../../../hooks/usePhotoUrls';
import { useReportMutations } from '../../../hooks/useReportMutations';
import { messageForReportError } from '../../../services/reportMessages';
import { colors, spacing, typography } from '../../../theme';

export default function EditarReporteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { report, isLoading, error, reload } = useReport(id);
  const { update } = useReportMutations();
  const photoUrls = usePhotoUrls([report?.photoPath ?? null]);
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
          title="No pudimos abrir el reporte"
          message={error ?? 'Puede que ya no exista.'}
          actionLabel={error ? 'Reintentar' : 'Volver'}
          onAction={error ? reload : () => router.back()}
        />
      </Screen>
    );
  }

  if (!canEdit(report)) {
    return (
      <Screen>
        <EmptyState
          title="Este reporte ya no se puede editar"
          message="Solo se editan los reportes propios que siguen pendientes."
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const save = async (draft: ReportDraft) => {
    setSaving(true);
    setSaveError(null);
    try {
      await update(report.id, draft, report.photoPath);
      router.back();
    } catch (caught) {
      setSaveError(messageForReportError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <ReportForm
          initial={{
            title: report.title,
            description: report.description,
            category: report.category,
            priority: report.priority,
            address: report.address,
          }}
          initialLocation={{
            latitude: report.latitude,
            longitude: report.longitude,
            accuracyM: report.accuracyM,
          }}
          hasInitialPhoto={report.photoPath !== null || report.localPhotoUri !== null}
          initialPhotoUrl={report.localPhotoUri ?? (report.photoPath ? photoUrls[report.photoPath] : null)}
          submitLabel="Guardar cambios"
          isSubmitting={isSaving}
          onSubmit={save}
        />
        {saveError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {saveError}
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
  },
  error: {
    ...typography.meta,
    color: colors.danger,
    marginTop: spacing.md,
  },
});
