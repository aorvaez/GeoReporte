import * as Haptics from 'expo-haptics';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { useSync } from '../../context/sync';
import { colors, spacing, typography } from '../../theme';

export default function AjustesScreen() {
  const { online, syncing, pendingCount, requestSync } = useSync();

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Ajustes
      </Text>
      <Text style={styles.note}>
        {online ? 'Conectado a internet.' : 'Sin conexión. Los cambios se guardan en el celular.'}
      </Text>
      <Text style={styles.note}>
        {pendingCount} {pendingCount === 1 ? 'cambio' : 'cambios'} sin sincronizar.
      </Text>
      <Button
        label={syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
        disabled={!online || syncing}
        onPress={() => void requestSync({ force: true })}
        style={styles.spaced}
      />
      <Button
        label="Probar vibración"
        variant="secondary"
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }}
        style={styles.spaced}
      />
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
