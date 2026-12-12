import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';

/** Case ronde animée : remplissage + petit rebond lors de la validation. */
export function Checkbox({ checked, size = 30 }: { checked: boolean; size?: number }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const fill = useSharedValue(checked ? 1 : 0);
  const scale = useSharedValue(1);
  useEffect(() => {
    fill.value = withTiming(checked ? 1 : 0, { duration: reduce ? 0 : 180 });
    if (checked && !reduce) scale.value = withSequence(withTiming(0.82, { duration: 90 }), withSpring(1, { damping: 9, stiffness: 260 }));
  }, [checked, reduce, fill, scale]);
  const box = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: fill.value > 0.5 ? colors.primary : 'transparent',
    borderColor: fill.value > 0.5 ? colors.primary : colors.borderStrong,
  }));
  const tick = useAnimatedStyle(() => ({ opacity: fill.value, transform: [{ scale: 0.6 + fill.value * 0.4 }] }));
  return (
    <Animated.View style={[styles.box, { width: size, height: size, borderRadius: size / 2 }, box]}>
      <Animated.View style={tick}>
        <Check size={size * 0.56} color={colors.onPrimary} strokeWidth={2.6} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ box: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' } });
