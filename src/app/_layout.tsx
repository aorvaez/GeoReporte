import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';

import { SessionProvider, useSession } from '../context/session';
import { SyncProvider } from '../context/sync';
import { DATABASE_NAME, migrateDatabase } from '../data/database';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
      <SessionProvider>
        <SyncProvider>
          <RootStack />
        </SyncProvider>
      </SessionProvider>
    </SQLiteProvider>
  );
}

function RootStack() {
  const { isReady, isLoggedIn } = useSession();

  // Mientras se lee la sesión guardada no se muestra ninguna pantalla.
  if (!isReady) return null;

  // Las pantallas de reporte se abren encima del menú; por eso van en la raíz, detrás del mismo guard.
  const reportHeader = {
    headerShown: true,
    headerStyle: { backgroundColor: colors.ink },
    headerTintColor: colors.hazard,
  };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isLoggedIn}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="reporte/[id]" options={{ ...reportHeader, title: 'Detalle' }} />
        <Stack.Screen name="reporte/editar/[id]" options={{ ...reportHeader, title: 'Editar reporte' }} />
      </Stack.Protected>
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
