import React, { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { BADGES } from '@/domain/badges';
import { levelCaption, levelName } from '@/domain/xp';
import { haptics } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { BadgeMedal } from './BadgeMedal';
import { Button } from './ui/Button';
import { Text } from './ui/Text';
import { Mountain } from 'lucide-react-native';

/** Fenêtre de célébration (badge, niveau, défi terminé). Sobre : une à la fois, fermeture en un geste. */
export function CelebrationHost() {
  const celebration = useAppStore((s) => s.celebrations[0]);
  const dismiss = useAppStore((s) => s.dismissCelebration);
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const glow = useSharedValue(0.6);

  useEffect(() => {
    if (!celebration) return;
    haptics.success();
    if (!reduce) glow.value = withRepeat(withSequence(withTiming(1, { duration: 1400 }), withTiming(0.6, { duration: 1400 })), -1);
  }, [celebration, reduce, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: 0.9 + glow.value * 0.15 }] }));

  if (!celebration) return null;
  let overline = '';
  let title = '';
  let message = '';
  let visual: React.ReactNode = null;
  if (celebration.kind === 'badge') {
    const b = BADGES.find((x) => x.id === celebration.badgeId);
    if (!b) return null;
    overline = 'Nouveau badge';
    title = b.name;
    message = b.description;
    visual = <BadgeMedal badge={b} unlocked size={120} />;
  } else if (celebration.kind === 'level') {
    overline = `Niveau ${celebration.level}`;
    title = levelName(celebration.level);
    message = `${levelCaption(celebration.level)} Les niveaux reflètent ta régularité, pas ta valeur aux yeux de Dieu.`;
    visual = (
      <View style={[styles.levelDisc, { backgroundColor: colors.primary }]}>
        <Text variant="hero" color={colors.accent} style={{ fontSize: 48, lineHeight: 56 }}>{celebration.level}</Text>
      </View>
    );
  } else if (celebration.kind === 'challenge') {
    overline = 'Défi terminé';
    title = celebration.title;
    message = celebration.xp ? `Tu as tenu ta promesse. +${celebration.xp} XP de persévérance.` : 'Tu as tenu ta promesse.';
    visual = (
      <View style={[styles.levelDisc, { backgroundColor: colors.primary }]}>
        <Mountain size={48} color={colors.accent} strokeWidth={1.4} />
      </View>
    );
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => dismiss(celebration.id)} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(200)} style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(16)} style={[styles.card, { backgroundColor: colors.surface }]} accessibilityViewIsModal>
          <View style={styles.visual}>
            <Animated.View style={[styles.glow, { backgroundColor: colors.accentSoft }, glowStyle]} />
            {visual}
          </View>
          <Text variant="overline" tone="accent" center>{overline}</Text>
          <Text variant="title" center style={{ marginTop: space.xs }} accessibilityRole="header">{title}</Text>
          <Text tone="secondary" center style={{ marginTop: space.sm }}>{message}</Text>
          <Button label="Continuer" onPress={() => dismiss(celebration.id)} style={{ marginTop: space.xl, alignSelf: 'stretch' }} testID="celebration-continue" />
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: { width: '100%', maxWidth: 360, borderRadius: radius.xl, padding: space.xl, paddingTop: space.xxl },
  visual: { alignItems: 'center', justifyContent: 'center', height: 150, marginBottom: space.md },
  glow: { position: 'absolute', width: 150, height: 150, borderRadius: 75 },
  levelDisc: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
});
