import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Status } from '../domain/report';
import { statusLabel } from '../domain/reportRules';
import { radius, spacing, statusPalette, typography } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const STATUS_ICON: Record<Status, IconName> = {
  pending: 'time-outline',
  in_review: 'search-outline',
  in_progress: 'construct-outline',
  resolved: 'checkmark-circle-outline',
  rejected: 'close-circle-outline',
};

/** Estado con ícono y texto: nunca depende solo del color (design.md). */
export function StatusBadge({ status }: { status: Status }) {
  const palette = statusPalette[status];

  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <Ionicons name={STATUS_ICON[status]} size={16} color={palette.text} />
      <Text style={[styles.label, { color: palette.text }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.field,
  },
  label: {
    ...typography.meta,
  },
});
