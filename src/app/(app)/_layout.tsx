import { Drawer } from 'expo-router/drawer';

import { colors } from '../../theme';

export default function AppLayout() {
  return (
    <Drawer
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        drawerActiveTintColor: colors.primary,
      }}
    >
      <Drawer.Screen name="(tabs)" options={{ title: 'Reportes', drawerLabel: 'Reportes' }} />
      <Drawer.Screen name="ajustes" options={{ title: 'Ajustes', drawerLabel: 'Ajustes' }} />
    </Drawer>
  );
}
