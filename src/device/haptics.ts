import * as Haptics from 'expo-haptics';
import { Vibration } from 'react-native';

/**
 * Vibración corta al guardar con éxito (design.md: acompaña al mensaje, nunca lo reemplaza).
 * Si el módulo de háptica no responde, usa la vibración básica de React Native.
 */
export async function vibrateSuccess(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    Vibration.vibrate(60);
  }
}
