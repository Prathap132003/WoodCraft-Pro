import { BRAND_COLORS, type Tone } from '@woodcraft/shared-constants';

export const colors = {
  walnut: BRAND_COLORS.walnut,
  wood: BRAND_COLORS.darkWood,
  cream: BRAND_COLORS.cream,
  beige: BRAND_COLORS.beige,
  forest: BRAND_COLORS.forest,
  gold: BRAND_COLORS.gold,
  white: BRAND_COLORS.white,
  ink: '#2D211B',
  muted: '#7A6A5E',
  line: '#E5D9C8',
  goldSoft: '#F3EAD9',
  forestSoft: '#E3EBE5',
  danger: '#9B2C2C',
  dangerSoft: '#F8E5E3',
  warning: '#8A5A12',
  warningSoft: '#F7ECD5',
  info: '#2F5470',
  infoSoft: '#E3EDF4',
  whatsapp: '#1F7A4D',
} as const;

export const tones: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: '#EFE5D7', fg: colors.walnut },
  info: { bg: colors.infoSoft, fg: colors.info },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  success: { bg: colors.forestSoft, fg: colors.forest },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  accent: { bg: colors.goldSoft, fg: colors.walnut },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

export const shadow = {
  shadowColor: '#2D211B',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

/** Minimum touch target (Android 48dp / iOS 44pt). */
export const TOUCH = 48;
