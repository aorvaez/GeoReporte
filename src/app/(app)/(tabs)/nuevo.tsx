import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { ReportForm } from '../../../components/ReportForm';
import { Screen } from '../../../components/Screen';
import type { ReportDraft } from '../../../domain/reportRules';
import { useReportMutations } from '../../../hooks/useReportMutations';
import { messageForReportError } from '../../../services/reportMessages';
import { colors, spacing, typography } from '../../../theme';

export default function NuevoReporteScreen() {
  const router = useRouter();
  const { create } = useReportMutations();
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Cambiar la clave reinicia el formulario vacío después de guardar.
  const [formKey, setFormKey] = useState(0);

  const save = async (draft: ReportDraft) => {
    setSaving(true);
    setError(null);
    try {
      // Se guarda en el celular; el envío ocurre después, con o sin conexión.
      await create(draft);
      setFormKey((key) => key + 1);
      router.navigate('/');
    } catch (caught) {
      setError(messageForReportError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <ReportForm key={formKey} submitLabel="Guardar reporte" isSubmitting={isSaving} onSubmit={save} />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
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
