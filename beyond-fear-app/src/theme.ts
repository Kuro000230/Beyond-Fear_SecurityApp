/**
 * Every colour, size and space in the app comes from this file.
 * Temporary values: they will be replaced with the ones from the Figma design.
 */
export const colors = {
  background: '#FBF8FA',
  surface: '#FFFFFF',
  border: '#DDD3DB',
  text: '#2A1B28',
  textMuted: '#6A5A67',
  primary: '#7A2E6B',
  onPrimary: '#FFFFFF',
  primarySoft: '#F5E8F2',
  safe: '#1E7A4C',
  safeSoft: '#E5F4EB',
  /** Red is only for SOS, alerts and errors, so it always means something. */
  danger: '#C4212F',
  onDanger: '#FFFFFF',
  dangerSoft: '#FCE9EA',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { md: 12, lg: 20, pill: 999 } as const;

export const text = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
} as const;

/** Large enough to tap with a shaking hand. */
export const tapHeight = 52;
