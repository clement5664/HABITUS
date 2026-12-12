export const palette = {
  green900: '#183D32',
  green700: '#315C4B',
  green500: '#4F7D68',
  green300: '#9DBBA8',
  green100: '#DDE9DF',
  green50: '#EEF4EF',
  cream: '#F7F5EF',
  offWhite: '#FFFEFA',
  gold: '#C4A66A',
  goldSoft: '#EFE6D2',
  ink: '#202720',
  muted: '#85877F',
  border: '#E8E6DE',
  danger: '#A4473F',
};

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  elevated: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  heat: [string, string, string, string, string];
  overlay: string;
  tabBar: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  background: palette.cream,
  surface: palette.offWhite,
  surfaceAlt: '#F1EFE7',
  elevated: '#FFFFFF',
  text: palette.ink,
  textSecondary: palette.muted,
  textTertiary: '#A9AAA2',
  border: palette.border,
  borderStrong: '#D9D6CB',
  primary: palette.green900,
  primaryPressed: '#10291F',
  onPrimary: '#F7F5EF',
  primarySoft: palette.green100,
  accent: palette.gold,
  accentSoft: palette.goldSoft,
  danger: palette.danger,
  dangerSoft: '#F4E4E1',
  heat: ['#ECEAE2', '#D3E3D7', '#9DBBA8', '#4F7D68', '#183D32'],
  overlay: 'rgba(20, 28, 24, 0.42)',
  tabBar: 'rgba(255, 254, 250, 0.96)',
  shadow: '#183D32',
};

export const darkColors: ThemeColors = {
  background: '#151B18',
  surface: '#202923',
  surfaceAlt: '#1A221D',
  elevated: '#26302A',
  text: '#F2F0E9',
  textSecondary: '#A3A69C',
  textTertiary: '#6F746B',
  border: '#2E3832',
  borderStrong: '#3A463F',
  primary: '#BDA779',
  primaryPressed: '#A99566',
  onPrimary: '#151B18',
  primarySoft: '#2B3A31',
  accent: '#BDA779',
  accentSoft: '#3A3428',
  danger: '#D98479',
  dangerSoft: '#3A2522',
  heat: ['#232C26', '#2B4436', '#3A6650', '#558A6C', '#8FBC9E'],
  overlay: 'rgba(0,0,0,0.55)',
  tabBar: 'rgba(32, 41, 35, 0.97)',
  shadow: '#000000',
};

export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 44 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;

export const fonts = {
  display: 'DMSerifDisplay_400Regular',
  displayItalic: 'DMSerifDisplay_400Regular_Italic',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const type = {
  hero: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.3 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.2 },
  headline: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  subhead: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  callout: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2, textTransform: 'uppercase' as const },
  number: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, fontVariant: ['tabular-nums' as const] },
} as const;
