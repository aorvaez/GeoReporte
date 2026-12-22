import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { HazardTape } from '../../components/HazardTape';
import { Screen } from '../../components/Screen';
import { useSession } from '../../context/session';
import { colors, spacing, typography } from '../../theme';

export default function LoginScreen() {
  const { signIn } = useSession();

  return (
    <Screen>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          GeoReporte
        </Text>
        <HazardTape height={16} />
      </View>
      <Text style={styles.subtitle}>Reporta incidencias urbanas desde la calle.</Text>
      <Button label="Ingresar (demo)" onPress={signIn} />
      <Text style={styles.note}>
        Acceso provisorio. El inicio de sesión real llega en el paso 4 del MVP.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
    marginTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.screenTitle,
    color: colors.primary,
  },
  subtitle: {
    ...typography.body,
    color: colors.ink,
    marginBottom: spacing.xl,
  },
  note: {
    ...typography.meta,
    color: colors.muted,
    marginTop: spacing.lg,
  },
});
