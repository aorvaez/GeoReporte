import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../components/Button';
import { HazardTape } from '../../components/HazardTape';
import { Screen } from '../../components/Screen';
import { useSession } from '../../context/session';
import { colors, radius, spacing, touch, typography } from '../../theme';
import { messageForAuthError } from '../../services/authMessages';

export default function LoginScreen() {
  const { signIn } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setSending] = useState(false);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setSending(true);
    try {
      await signIn(email.trim(), password);
    } catch (caught) {
      setError(messageForAuthError(caught));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          GeoReporte
        </Text>
        <HazardTape height={16} />
      </View>
      <Text style={styles.subtitle}>Reporta incidencias urbanas desde la calle.</Text>

      <Text style={styles.label} nativeID="email-label">
        Correo
      </Text>
      <TextInput
        accessibilityLabelledBy="email-label"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />

      <Text style={styles.label} nativeID="password-label">
        Contraseña
      </Text>
      <TextInput
        accessibilityLabelledBy="password-label"
        secureTextEntry
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />

      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}

      <Button label={isSending ? 'Ingresando…' : 'Ingresar'} onPress={submit} disabled={isSending} />
      <Button
        label="Crear cuenta"
        variant="secondary"
        onPress={() => router.navigate('/registro')}
        style={styles.spaced}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
    marginTop: spacing.xl,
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
  label: {
    ...typography.meta,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  input: {
    ...typography.body,
    minHeight: touch.minSize,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    color: colors.ink,
  },
  error: {
    ...typography.meta,
    color: colors.danger,
    marginBottom: spacing.md,
  },
  spaced: {
    marginTop: spacing.md,
  },
});
