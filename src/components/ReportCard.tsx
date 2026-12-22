import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Report } from '../domain/report';
import { categoryLabel, priorityLabel } from '../domain/reportRules';
import { colors, radius, spacing, touch, typography } from '../theme';
import { StatusBadge } from './StatusBadge';

type ReportCardProps = {
  report: Report;
  onPress: () => void;
};

/** Tarjeta de la lista. La miniatura queda como marcador hasta que llegue la foto (paso 3). */
export function ReportCard({ report, onPress }: ReportCardProps) {
  const summary = `${report.title}, ${categoryLabel(report.category)}, ${priorityLabel(report.priority)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={summary}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.thumbnail}>
        <Ionicons name="image-outline" size={28} color={colors.muted} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {report.title}
        </Text>
        <Text style={styles.meta}>
          {categoryLabel(report.category)} · Prioridad {priorityLabel(report.priority).toLowerCase()}
        </Text>
        <StatusBadge status={report.status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: touch.minSize,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
  },
  pressed: {
    opacity: 0.85,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: radius.field,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.cardTitle,
    color: colors.ink,
  },
  meta: {
    ...typography.meta,
    color: colors.muted,
  },
});
