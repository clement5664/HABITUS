import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';

export function ProgressBar({ value, height = 8, color, track, style, label }: { value: number; height?: number; color?: string; track?: string; style?: StyleProp<ViewStyle>; label?: string }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const v = useSharedValue(0);
  const clamped = Math.max(0, Math.min(1, value || 0));
  useEffect(() => {
    v.value = reduce ? clamped : withTiming(clamped, { duration: 650, easing: Easing.out(Easing.cubic) });
  }, [clamped, reduce, v]);
  const anim = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { height, borderRadius: height, backgroundColor: track ?? colors.surfaceAlt }, style]}
    >
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color ?? colors.primary }, anim]} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { overflow: 'hidden', width: '100%' } });
