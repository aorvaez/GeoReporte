import { DrawerContentScrollView, DrawerItemList, type DrawerContentComponentProps } from 'expo-router/drawer';
import { StyleSheet, Text, View } from 'react-native';

import { useSession } from '../context/session';
import { colors, spacing, typography } from '../theme';

/** Menú lateral: muestra con qué cuenta se trabaja, sobre las opciones de siempre. */
export function AccountDrawer(props: DrawerContentComponentProps) {
  const { userEmail, role } = useSession();
  const roleLabel = role === 'inspector' ? 'Inspector' : role === 'resident' ? 'Vecino' : 'Sin cargar';

  return (
    <DrawerContentScrollView {...props}>
      <View style={styles.account}>
        <Text style={styles.label}>Sesión iniciada como</Text>
        <Text style={styles.email} accessibilityRole="text">
          {userEmail ?? 'Sin sesión'}
        </Text>
        <Text style={styles.label} accessibilityRole="text">
          Rol: {roleLabel}
        </Text>
      </View>
      <DrawerItemList {...props} />
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  account: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  label: {
    ...typography.meta,
    color: colors.muted,
  },
  email: {
    ...typography.body,
    color: colors.ink,
  },
});
