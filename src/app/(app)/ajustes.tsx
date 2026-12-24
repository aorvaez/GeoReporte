import * as Haptics from 'expo-haptics';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { useSync } from '../../context/sync';
import { colors, spacing, typography } from '../../theme';

export default function AjustesScreen() {
  const { countPendingChanges, signOutAndClear } = useSync();

  // Si quedan cambios sin enviar, se avisa antes de borrarlos.
  const confirmSignOut = async () => {
    const pending = await countPendingChanges();
    if (pending === 0) {
      await signOutAndClear();
      return;
    }
    Alert.alert(
      'Hay cambios sin enviar',
      `Tienes ${pending} ${pending === 1 ? 'cambio' : 'cambios'} que aún no llegaron al servidor. ` +
        'Si no los guardas antes de salir, se borrarán. Conéctate y espera a que se envíen para no perderlos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir y borrar', style: 'destructive', onPress: () => void signOutAndClear() },
      ],
    );
  };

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
      <Button label="Cerrar sesión" variant="destructive" onPress={() => void confirmSignOut()} style={styles.spaced} />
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
