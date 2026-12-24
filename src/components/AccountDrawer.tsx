import { DrawerContentScrollView, DrawerItemList, type DrawerContentComponentProps } from 'expo-router/drawer';
import { StyleSheet, Text, View } from 'react-native';

import { useConfirmSignOut } from '../hooks/useConfirmSignOut';
import { useSession } from '../context/session';
import { useSync } from '../context/sync';
import { colors, spacing, typography } from '../theme';
import { Button } from './Button';

/** Menú lateral: cuenta con la que se trabaja, opciones y cierre de sesión. */
export function AccountDrawer(props: DrawerContentComponentProps) {
  const { userEmail, role } = useSession();
  const confirmSignOut = useConfirmSignOut();
  const { online, syncing, pendingCount, requestSync } = useSync();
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
      <View style={styles.sync}>
        <Text style={styles.label}>{online ? 'En línea' : 'Sin conexión'}</Text>
        <Text style={styles.label}>
          {pendingCount} {pendingCount === 1 ? 'cambio' : 'cambios'} sin sincronizar
        </Text>
        <Button
          label={syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
          variant="secondary"
          disabled={!online || syncing}
          onPress={() => void requestSync({ force: true })}
        />
      </View>
      <View style={styles.footer}>
        <Button label="Cerrar sesión" variant="destructive" onPress={() => void confirmSignOut()} />
      </View>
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
  sync: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
});
