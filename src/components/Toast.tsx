import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles, Info, AlertCircle } from 'lucide-react-native';
import { useToast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui/Text';

export function ToastHost() {
  const t = useToast((s) => s.toast);
  const hide = useToast((s) => s.hide);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(hide, t.tone === 'error' ? 3200 : 1800);
    return () => clearTimeout(timer);
  }, [t, hide]);
  if (!t) return null;
  const Icon = t.tone === 'xp' ? Sparkles : t.tone === 'error' ? AlertCircle : Info;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', paddingTop: insets.top + 8 }]}>
      <Animated.View
        key={t.id}
        entering={FadeInUp.springify().damping(18)}
        exiting={FadeOutUp.duration(180)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[styles.toast, { backgroundColor: t.tone === 'error' ? colors.danger : colors.primary }]}
      >
        <Icon size={16} color={t.tone === 'xp' ? colors.accent : colors.onPrimary} strokeWidth={2} />
        <Text variant="callout" color={colors.onPrimary}>{t.message}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 40, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4, maxWidth: '90%' },
});
