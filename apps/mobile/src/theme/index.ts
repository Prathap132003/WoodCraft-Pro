import { Platform } from 'react-native';
import { BRAND_COLORS, type Tone } from '@woodcraft/shared-constants';

/** Triple Dot WoodCraft palette – cream & walnut, matching the brand mockups. */
export const colors = {
  walnut: BRAND_COLORS.walnut,
  wood: BRAND_COLORS.darkWood,
  cream: BRAND_COLORS.cream,
  surface: '#FFFCF8',
  beige: BRAND_COLORS.beige,
  sand: '#E7D3BB',
  caramel: BRAND_COLORS.caramel,
  forest: BRAND_COLORS.forest,
  gold: BRAND_COLORS.gold,
  white: BRAND_COLORS.white,
  ink: '#3B2416',
  muted: '#87705F',
  line: '#ECDCC8',
  goldSoft: '#F6EAD9',
  forestSoft: '#E4EFE6',
  danger: BRAND_COLORS.danger,
  dangerSoft: '#F9E4E0',
  warning: BRAND_COLORS.warning,
  warningSoft: '#F8ECD4',
  info: '#2F5470',
  infoSoft: '#E3EDF4',
  whatsapp: '#1F7A4D',
} as const;

/** Serif for headings, like the mockups (system serif – no font download needed). */
export const serif = Platform.select({ android: 'serif', ios: 'Georgia', default: undefined });

export const tones: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: '#F1E4D3', fg: colors.walnut },
  info: { bg: colors.infoSoft, fg: colors.info },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  success: { bg: colors.forestSoft, fg: colors.forest },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  accent: { bg: colors.goldSoft, fg: colors.walnut },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;

export const shadow = {
  shadowColor: '#5B3A22',
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

/** Minimum touch target (Android 48dp / iOS 44pt). */
export const TOUCH = 48;
