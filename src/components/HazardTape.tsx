import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colors } from '../theme';

type HazardTapeProps = {
  /** Alto de la cinta en puntos (design.md: 6, 8 o 16). */
  height?: number;
  style?: ViewStyle;
};

const STRIPE_WIDTH = 16;
const STRIPE_COUNT = 80;

/**
 * Cinta de seguridad amarilla y negra con franjas a 45°.
 * Es decorativa: se oculta a los lectores de pantalla y no lleva texto.
 */
export function HazardTape({ height = 8, style }: HazardTapeProps) {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.clip, { height }, style]}
    >
      <View style={[styles.band, { top: -height / 2, height: height * 2 }]}>
        {Array.from({ length: STRIPE_COUNT }, (_, index) => (
          <View
            key={index}
            style={[
              styles.stripe,
              { backgroundColor: index % 2 === 0 ? colors.hazard : colors.ink },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    width: '100%',
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    left: -STRIPE_WIDTH * 4,
    flexDirection: 'row',
    transform: [{ skewX: '-45deg' }],
  },
  stripe: {
    width: STRIPE_WIDTH,
    height: '100%',
  },
});
