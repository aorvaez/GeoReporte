import * as Network from 'expo-network';

/** Hay conexión a internet, no solo una red local. En iOS coincide con isConnected. */
export async function isOnline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === true && state.isInternetReachable !== false;
  } catch {
    return false;
  }
}

/** Avisa cada vez que cambia la conexión. Devuelve la función para dejar de escuchar. */
export function onOnlineChange(listener: (online: boolean) => void): () => void {
  const subscription = Network.addNetworkStateListener((state) => {
    listener(state.isConnected === true && state.isInternetReachable !== false);
  });
  return () => subscription.remove();
}
