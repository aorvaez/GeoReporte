import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme';

/** Aviso visible cuando no hay conexión. Los cambios igual se guardan en el celular. */
export function OfflineBanner() {
  return (
    <View accessibilityRole="alert" style={styles.banner}>
      <Text style={styles.text}>Sin conexión. Tus cambios se guardan en el celular y se enviarán después.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: radius.field,
    backgroundColor: colors.hazard,
  },
  text: {
    ...typography.meta,
    color: colors.ink,
  },
});
