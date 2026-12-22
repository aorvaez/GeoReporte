// Traduce los errores de Supabase Auth a mensajes en español para el usuario.

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_address_invalid: 'El correo no es válido.',
  user_already_exists: 'Ya existe una cuenta con ese correo.',
  weak_password: 'La contraseña es demasiado débil. Usa al menos 8 caracteres.',
  email_provider_disabled: 'El ingreso con correo no está activado en el servidor. Avisa al equipo.',
  signup_disabled: 'El registro de cuentas está desactivado en el servidor.',
  email_not_confirmed: 'Debes confirmar tu correo antes de ingresar.',
  over_request_rate_limit: 'Hiciste demasiados intentos. Espera un momento.',
};

export function messageForAuthError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (code in MESSAGES) return MESSAGES[code];

  const isNetwork = error instanceof TypeError;
  return isNetwork
    ? 'Sin conexión. Revisa tu internet e intenta de nuevo.'
    : 'No pudimos completar la operación. Intenta de nuevo.';
}
