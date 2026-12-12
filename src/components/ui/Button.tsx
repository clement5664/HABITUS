import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'light';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  size?: 'md' | 'lg' | 'sm';
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, loading, size = 'md', style, accessibilityHint, testID }: ButtonProps) {
  const { colors } = useTheme();
  const bg: Record<Variant, string> = { primary: colors.primary, secondary: colors.surface, ghost: 'transparent', danger: colors.dangerSoft, light: '#F7F5EF' };
  const fg: Record<Variant, string> = { primary: colors.onPrimary, secondary: colors.text, ghost: colors.primary, danger: colors.danger, light: '#183D32' };
  const h = size === 'lg' ? 56 : size === 'sm' ? 38 : 48;
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        styles.base,
        { height: h, backgroundColor: bg[variant], paddingHorizontal: size === 'sm' ? space.md : space.xl },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        (disabled || loading) && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text variant={size === 'sm' ? 'callout' : 'subhead'} color={fg[variant]} style={size === 'lg' ? { fontSize: 16 } : undefined}>
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
