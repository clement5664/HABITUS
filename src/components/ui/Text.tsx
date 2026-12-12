import React from 'react';
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { type } from '@/theme/tokens';

type Variant = keyof typeof type;
type Tone = 'default' | 'secondary' | 'tertiary' | 'primary' | 'accent' | 'inverse' | 'danger';

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  center?: boolean;
  color?: string;
}

export function Text({ variant = 'body', tone = 'default', center, color, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const toneColor: Record<Tone, string> = {
    default: colors.text,
    secondary: colors.textSecondary,
    tertiary: colors.textTertiary,
    primary: colors.primary,
    accent: colors.accent,
    inverse: colors.onPrimary,
    danger: colors.danger,
  };
  const base: TextStyle = { ...(type[variant] as TextStyle), color: color ?? toneColor[tone], ...(center ? { textAlign: 'center' as const } : null) };
  return <RNText maxFontSizeMultiplier={1.6} {...rest} style={[base, style]} />;
}
