import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../../../components/Screen';
import { OfflineBanner } from '../../../components/OfflineBanner';
import { listLocalStatusCategories } from '../../../data/reportStore';
import { CATEGORIES, STATUSES } from '../../../domain/report';
import { categoryLabel, statusLabel } from '../../../domain/reportRules';
import { barRatio, summarizeReports, type ReportSummary } from '../../../domain/reportFilters';
import { useSync } from '../../../context/sync';
import { colors, radius, spacing, typography } from '../../../theme';

export default function ResumenScreen() {
  const db = useSQLiteContext();
  const { online, pendingCount } = useSync();
  const [summary, setSummary] = useState<ReportSummary | null>(null);

  // Se recalcula cada vez que se abre la pestaña, así refleja lo último guardado o sincronizado.
  useFocusEffect(
    useCallback(() => {
      listLocalStatusCategories(db).then((rows) => setSummary(summarizeReports(rows)));
    }, [db]),
  );

  if (!summary) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  const maxCategory = Math.max(0, ...CATEGORIES.map((category) => summary.byCategory[category]));

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        {!online ? <OfflineBanner /> : null}

        <View style={styles.card}>
          <Text style={styles.total}>{summary.total}</Text>
          <Text style={styles.label}>reportes guardados en este celular</Text>
          {pendingCount > 0 ? (
            <Text style={styles.note}>
              {pendingCount} {pendingCount === 1 ? 'cambio' : 'cambios'} sin sincronizar: el resumen cambiará al enviarlos.
            </Text>
          ) : null}
        </View>

        <Text style={styles.heading}>Por estado</Text>
        <View style={styles.card}>
          {STATUSES.map((status) => (
            <View key={status} style={styles.row}>
              <Text style={styles.rowLabel}>{statusLabel(status)}</Text>
              <Text style={styles.rowValue}>{summary.byStatus[status]}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.heading}>Por categoría</Text>
        <View style={styles.card}>
          {CATEGORIES.map((category) => {
            const count = summary.byCategory[category];
            return (
              <View key={category} style={styles.barRow}>
                <View style={styles.barHeader}>
                  <Text style={styles.rowLabel}>{categoryLabel(category)}</Text>
                  <Text style={styles.rowValue}>{count}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${barRatio(count, maxCategory) * 100}%` }]} />
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: {
    marginVertical: spacing.xl,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  total: {
    fontSize: 40,
    fontWeight: '700',
    color: colors.primary,
  },
  label: {
    ...typography.meta,
    color: colors.muted,
  },
  note: {
    ...typography.meta,
    color: colors.danger,
  },
  heading: {
    ...typography.cardTitle,
    color: colors.ink,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowLabel: {
    ...typography.body,
    color: colors.ink,
  },
  rowValue: {
    ...typography.body,
    color: colors.ink,
    fontWeight: '700',
  },
  barRow: {
    gap: spacing.xs,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  track: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  fill: {
    height: 12,
    backgroundColor: colors.primary,
  },
});
