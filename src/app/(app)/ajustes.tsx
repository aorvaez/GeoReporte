import * as Haptics from 'expo-haptics';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { useSession } from '../../context/session';
import { colors, spacing, typography } from '../../theme';

export default function AjustesScreen() {
  const { signOut } = useSession();

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Ajustes
      </Text>
      <Text style={styles.note}>
        El estado de la red y la sincronización llegan en los pasos 5 y 6 del MVP.
      </Text>
      <Button
        label="Probar vibración"
        variant="secondary"
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }}
        style={styles.spaced}
      />
      <Button label="Cerrar sesión" variant="destructive" onPress={signOut} style={styles.spaced} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.screenTitle,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  note: {
    ...typography.body,
    color: colors.muted,
    marginBottom: spacing.xl,
  },
  spaced: {
    marginBottom: spacing.md,
  },
});
