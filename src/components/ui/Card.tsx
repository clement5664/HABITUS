import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function Card({ style, padded = true, elevated = false, ...rest }: ViewProps & { padded?: boolean; elevated?: boolean }) {
  const { colors, dark } = useTheme();
  return (
    <View
      {...rest}
      style={[
        styles.base,
        { backgroundColor: colors.surface, borderColor: colors.border },
        padded && { padding: space.lg },
        elevated && !dark && { shadowColor: colors.shadow, shadowOpacity: 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth * 2 },
});
