import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useSync } from '../context/sync';

/**
 * Pide confirmación antes de cerrar sesión. Si quedan cambios sin enviar,
 * avisa que se borrarán al salir.
 */
export function useConfirmSignOut() {
  const { countPendingChanges, signOutAndClear } = useSync();

  return useCallback(async () => {
    const pending = await countPendingChanges();

    if (pending === 0) {
      Alert.alert('¿Cerrar sesión?', 'Tendrás que volver a ingresar con tu correo y contraseña.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar sesión', style: 'destructive', onPress: () => void signOutAndClear() },
      ]);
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
  }, [countPendingChanges, signOutAndClear]);
}
