// Valores de docs/design.md. Toda pantalla usa estas constantes, nunca colores sueltos.

export const colors = {
  primary: '#0F4C5C',
  onPrimary: '#FFFFFF',
  hazard: '#FFC400',
  ink: '#1A1A1A',
  muted: '#55606A',
  border: '#7A858E',
  background: '#F4F6F7',
  surface: '#FFFFFF',
  danger: '#B3261E',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  field: 8,
  card: 12,
} as const;

export const touch = {
  minSize: 48,
} as const;

export const typography = {
  screenTitle: { fontSize: 22, fontWeight: '700' },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  button: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 14, fontWeight: '500' },
} as const;
