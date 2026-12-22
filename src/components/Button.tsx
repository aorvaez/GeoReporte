import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { colors, radius, touch, typography } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: ViewStyle;
};

const palette: Record<ButtonVariant, { background: string; text: string; border: string }> = {
  primary: { background: colors.primary, text: colors.onPrimary, border: colors.primary },
  secondary: { background: colors.surface, text: colors.primary, border: colors.primary },
  destructive: { background: colors.surface, text: colors.danger, border: colors.danger },
};

/** Botón con área táctil mínima de 48 puntos y estado deshabilitado visible. */
export function Button({ label, onPress, variant = 'primary', disabled = false, style }: ButtonProps) {
  const colorSet = palette[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colorSet.background, borderColor: colorSet.border },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text style={[styles.label, { color: colorSet.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.minSize,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderRadius: radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    ...typography.button,
  },
});
