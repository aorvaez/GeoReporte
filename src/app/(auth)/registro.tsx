import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';

import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { useSession } from '../../context/session';
import { messageForAuthError } from '../../services/authMessages';
import { colors, radius, spacing, touch, typography } from '../../theme';

export default function RegistroScreen() {
  const { signUp } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setSending] = useState(false);

  const submit = async () => {
    setError(null);
    if (!email.trim()) {
      setError('Escribe tu correo.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setSending(true);
    try {
      await signUp(email.trim(), password);
      // Con la sesión iniciada, el guard de la raíz cambia de pantalla por sí solo.
    } catch (caught) {
      setError(messageForAuthError(caught));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Crear cuenta
      </Text>
      <Text style={styles.subtitle}>Te registras como vecino.</Text>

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
        Contraseña (mínimo 8 caracteres)
      </Text>
      <TextInput
        accessibilityLabelledBy="password-label"
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />

      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}

      <Button label={isSending ? 'Creando cuenta…' : 'Crear cuenta'} onPress={submit} disabled={isSending} />
      <Button
        label="Volver a ingresar"
        variant="secondary"
        onPress={() => router.navigate('/login')}
        style={styles.spaced}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.screenTitle,
    color: colors.primary,
    marginTop: spacing.xl,
  },
  subtitle: {
    ...typography.body,
    color: colors.ink,
    marginVertical: spacing.lg,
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
