/** Every colour, font, size and space in the app comes from this file. It follows the approved design. */
export const colors = {
  background: '#EFE8FF',
  surface: '#FFFFFF',
  border: '#EEE9F5',
  /** Darker than in the design, so the edges of things to type in or tap are easy to see. */
  controlBorder: '#CBBFDD',
  text: '#211831',
  textMuted: '#685D75',
  primary: '#623BBB',
  onPrimary: '#FFFFFF',
  primarySoft: '#EEE6FC',
  /** A soft purple that still shows on the purple page background, for notes and panels placed straight on it. */
  primaryTint: '#E3D7FC',
  primaryLight: '#DCC8FB',
  heroLight: '#7650B3',
  heroDark: '#312151',
  safe: '#1F6E50',
  safeSoft: '#DDF2E8',
  warm: '#8A3F2A',
  warmSoft: '#FCE6D6',
  /** Red is only for SOS, alerts and errors, so it always means something. */
  danger: '#A72D4B',
  onDanger: '#FFFFFF',
  dangerText: '#852341',
  dangerSoft: '#FBE4EA',
  callLight: '#674785',
  callDark: '#231938',
  callText: '#EADFF8',
  callButton: '#4B3565',
  hangUp: '#B02C4C',
  answer: '#147350',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { sm: 10, md: 13, lg: 18, xl: 24, pill: 999 } as const;

/** Each weight is its own font file, so styles choose a font and never set fontWeight. */
export const fonts = {
  display: 'Manrope_600SemiBold',
  displayBold: 'Manrope_700Bold',
  regular: 'DMSans_400Regular',
  strong: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

export const text = {
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, letterSpacing: -0.9 },
  heading: { fontFamily: fonts.display, fontSize: 19, lineHeight: 25, letterSpacing: -0.7 },
  label: { fontFamily: fonts.strong, fontSize: 15, lineHeight: 21 },
  button: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  tag: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, letterSpacing: 1.2 },
} as const;

/** Large enough to tap with a shaking hand. */
export const tapHeight = 48;
