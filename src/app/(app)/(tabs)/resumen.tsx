import { Text } from 'react-native';

import { Screen } from '../../../components/Screen';
import { colors, typography } from '../../../theme';

export default function ResumenScreen() {
  return (
    <Screen>
      <Text style={{ ...typography.body, color: colors.muted }}>
        El resumen por estado y categoría se construye en el paso 7 del MVP.
      </Text>
    </Screen>
  );
}
