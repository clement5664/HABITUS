import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming, FadeIn } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { ProgressBar } from '../ui/ProgressBar';
import { Text } from '../ui/Text';

/** Carte maîtresse « Ma journée avec Dieu ». */
export function DayCard({ done, total, celebrateKey }: { done: number; total: number; celebrateKey: number }) {
  const { colors, dark } = useTheme();
  const reduce = useReducedMotion();
  const ratio = total ? done / total : 0;
  const complete = total > 0 && done === total;
  const shine = useSharedValue(0);
  useEffect(() => {
    if (complete && celebrateKey && !reduce) {
      shine.value = 0;
      shine.value = withSequence(withTiming(1, { duration: 500 }), withDelay(900, withTiming(0, { duration: 700 })));
    }
  }, [complete, celebrateKey, reduce, shine]);
  const shineStyle = useAnimatedStyle(() => ({ opacity: shine.value * 0.9, transform: [{ scale: 0.8 + shine.value * 0.4 }] }));
  const bg = dark ? '#1F3329' : colors.primary;
  const fg = dark ? colors.text : '#F7F5EF';
  const sub = dark ? colors.textSecondary : 'rgba(247,245,239,0.68)';

  return (
    <View style={[styles.card, { backgroundColor: bg }]} accessible accessibilityLabel={`Ma journée avec Dieu : ${done} sur ${total} habitudes accomplies, ${Math.round(ratio * 100)} pour cent`}>
      {/* Motif discret : arcs concentriques dorés */}
      <Svg width={220} height={220} style={styles.motif} pointerEvents="none">
        {[60, 90, 120, 150].map((r, i) => (
          <Circle key={r} cx={200} cy={20} r={r} stroke={colors.accent} strokeOpacity={0.16 - i * 0.03} strokeWidth={1} fill="none" />
        ))}
        <Path d="M200 0 L200 40 M180 20 L220 20" stroke={colors.accent} strokeOpacity={0.3} strokeWidth={1} />
      </Svg>
      <Animated.View pointerEvents="none" style={[styles.shine, { backgroundColor: colors.accent }, shineStyle]} />

      <Text variant="overline" color={colors.accent}>Aujourd’hui</Text>
      <Text variant="title" color={fg} style={{ marginTop: 6 }}>Ma journée avec Dieu</Text>

      <View style={styles.numbers}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text variant="hero" color={fg} style={{ fontSize: 44, lineHeight: 50 }} testID="day-done">{done}</Text>
          <Text variant="headline" color={sub} style={{ marginLeft: 4 }}>/ {total}</Text>
        </View>
        <Text variant="subhead" color={colors.accent} testID="day-percent">{Math.round(ratio * 100)} %</Text>
      </View>
      <Text variant="callout" color={sub} style={{ marginBottom: space.md }}>
        {total === 0 ? 'Aucune habitude prévue aujourd’hui' : done > 1 ? 'habitudes accomplies' : 'habitude accomplie'}
      </Text>
      <ProgressBar value={ratio} height={6} color={colors.accent} track={dark ? 'rgba(255,255,255,0.08)' : 'rgba(247,245,239,0.16)'} label="Progression de la journée" />
      {complete ? (
        <Animated.View entering={FadeIn.duration(400)}>
          <Text variant="callout" color={fg} style={{ marginTop: space.md }}>Tout est accompli pour aujourd’hui. Rends grâce pour cette journée.</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: space.xl, overflow: 'hidden' },
  motif: { position: 'absolute', right: -10, top: -10 },
  shine: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -80, top: -80, opacity: 0 },
  numbers: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space.lg },
});
