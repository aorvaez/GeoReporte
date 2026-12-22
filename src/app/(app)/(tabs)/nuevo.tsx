import { Text } from 'react-native';

import { Screen } from '../../../components/Screen';
import { colors, typography } from '../../../theme';

export default function NuevoReporteScreen() {
  return (
    <Screen>
      <Text style={{ ...typography.body, color: colors.muted }}>
        El formulario de reporte se construye en el paso 2 del MVP.
      </Text>
    </Screen>
  );
}
