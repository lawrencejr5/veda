/**
 * Two-layer color system for Veda:
 * 1. `Palette` — raw earthy, warm-neutral, terracotta, and sage tokens.
 * 2. `Colors` — semantic `light` and `dark` theme mappings consumed by UI & navigation.
 */

export const Palette = {
  // Neutrals & Warm Creams (Light surfaces & text)
  white: '#FFFFFF',
  warmWhite: '#FCFBF8',
  cream: '#F4F0E8',
  creamMuted: '#EDE7DC',
  sand: '#E8DFD1',
  sandBorder: '#E2D9CB',

  // Warm Dark Neutrals (Dark surfaces, light-mode accents & dark text)
  charcoal950: '#141311',
  charcoal900: '#1E1D1B',
  charcoal850: '#262421',
  charcoal800: '#2F2C28',
  charcoal700: '#3D3934',

  // Warm Stone Grays (Secondary & muted text)
  stone600: '#6F6A62',
  stone500: '#8C867C',
  stone400: '#A49E94',
  stone300: '#B8B2A7',
  stone200: '#D6D0C5',

  // Terracotta (Primary brand)
  terracotta300: '#E09675',
  terracotta400: '#D37F59',
  terracotta500: '#C6724D',
  terracotta600: '#AD5D3B',
  terracotta900: '#4A2719',

  // Sage Green (Secondary brand)
  sage300: '#9BB29E',
  sage400: '#849B87',
  sage600: '#5E7461',
  sage900: '#243026',

  // Semantic Status (Harmonized with warm earthy tones)
  successLight: '#5E8C6A',
  successDark: '#7FB08B',
  warningLight: '#D49442',
  warningDark: '#E5AE63',
  errorLight: '#C85545',
  errorDark: '#E07363',
  infoLight: '#5A8296',
  infoDark: '#7BA5BA',
} as const;

export type ThemeColors = {
  // Brand
  primary: string;
  primaryContainer: string;
  onPrimary: string;
  onPrimaryContainer: string;
  secondary: string;
  secondaryContainer: string;
  onSecondary: string;
  onSecondaryContainer: string;
  accent: string;
  onAccent: string;

  // Surfaces & Backgrounds
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;

  // Typography
  text: string;
  textSecondary: string;
  textMuted: string;

  // Borders & Dividers
  border: string;
  divider: string;

  // Status
  success: string;
  warning: string;
  error: string;
  info: string;

  // Effects
  overlay: string;
  shadow: string;

  // Expo Router / Tab Bar compatibility
  tint: string;
  tabIconDefault: string;
  tabIconSelected: string;
  tabBarBackground: string;
};

const light: ThemeColors = {
  primary: Palette.terracotta500,
  primaryContainer: Palette.terracotta600,
  onPrimary: Palette.white,
  onPrimaryContainer: Palette.warmWhite,
  secondary: Palette.sage400,
  secondaryContainer: Palette.sand,
  onSecondary: Palette.white,
  onSecondaryContainer: Palette.charcoal900,
  accent: Palette.charcoal900,
  onAccent: Palette.warmWhite,

  background: Palette.cream,
  surface: Palette.warmWhite,
  surfaceElevated: Palette.white,
  surfaceMuted: Palette.sand,

  text: Palette.charcoal900,
  textSecondary: Palette.stone600,
  textMuted: Palette.stone400,

  border: Palette.sandBorder,
  divider: Palette.creamMuted,

  success: Palette.successLight,
  warning: Palette.warningLight,
  error: Palette.errorLight,
  info: Palette.infoLight,

  overlay: 'rgba(30, 29, 27, 0.45)',
  shadow: 'rgba(30, 29, 27, 0.08)',

  tint: Palette.terracotta500,
  tabIconDefault: Palette.stone400,
  tabIconSelected: Palette.terracotta500,
  tabBarBackground: Palette.warmWhite,
};

const dark: ThemeColors = {
  primary: Palette.terracotta300,
  primaryContainer: Palette.terracotta900,
  onPrimary: Palette.charcoal950,
  onPrimaryContainer: Palette.terracotta300,
  secondary: Palette.sage300,
  secondaryContainer: Palette.sage900,
  onSecondary: Palette.charcoal950,
  onSecondaryContainer: Palette.sage300,
  accent: Palette.cream,
  onAccent: Palette.charcoal950,

  background: Palette.charcoal950,
  surface: Palette.charcoal900,
  surfaceElevated: Palette.charcoal850,
  surfaceMuted: Palette.charcoal800,

  text: Palette.cream,
  textSecondary: Palette.stone300,
  textMuted: Palette.stone500,

  border: Palette.charcoal700,
  divider: Palette.charcoal800,

  success: Palette.successDark,
  warning: Palette.warningDark,
  error: Palette.errorDark,
  info: Palette.infoDark,

  overlay: 'rgba(0, 0, 0, 0.65)',
  shadow: 'rgba(0, 0, 0, 0.35)',

  tint: Palette.terracotta300,
  tabIconDefault: Palette.stone500,
  tabIconSelected: Palette.terracotta300,
  tabBarBackground: Palette.charcoal900,
};

const Colors = {
  light,
  dark,
} as const;

export type ColorScheme = keyof typeof Colors;
export type ColorToken = keyof ThemeColors;

export default Colors;
