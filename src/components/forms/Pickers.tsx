import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Icon, ICON_NAMES } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';
import { haptics } from '@/services/haptics';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

export function WeekdayPicker({ value, onChange, single }: { value: number[]; onChange: (v: number[]) => void; single?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.weekRow}>
      {ORDER.map((d) => {
        const sel = value.includes(d);
        return (
          <PressableScale
            key={d}
            accessibilityRole={single ? 'radio' : 'checkbox'}
            accessibilityState={single ? { selected: sel } : { checked: sel }}
            accessibilityLabel={NAMES[d]}
            onPress={() => { haptics.selection(); onChange(single ? [d] : sel ? value.filter((x) => x !== d) : [...value, d]); }}
            style={[styles.day, { backgroundColor: sel ? colors.primary : colors.surface, borderColor: sel ? colors.primary : colors.border }]}
          >
            <Text variant="callout" color={sel ? colors.onPrimary : colors.text}>{LETTERS[d]}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: IconName) => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.iconGrid}>
      {ICON_NAMES.map((n) => {
        const sel = value === n;
        return (
          <PressableScale key={n} onPress={() => { haptics.selection(); onChange(n); }} accessibilityRole="radio" accessibilityState={{ selected: sel }} accessibilityLabel={`Icône ${n}`} style={[styles.iconCell, { backgroundColor: sel ? colors.primary : colors.surface, borderColor: sel ? colors.primary : colors.border }]}>
            <Icon name={n} size={20} color={sel ? colors.onPrimary : colors.text} />
          </PressableScale>
        );
      })}
    </View>
  );
}

export function Stepper({ value, onChange, min, max, step = 1, suffix, label }: { value: number; onChange: (n: number) => void; min: number; max: number; step?: number; suffix?: string; label: string }) {
  const { colors } = useTheme();
  const set = (n: number) => { haptics.selection(); onChange(Math.max(min, Math.min(max, n))); };
  return (
    <View style={[styles.stepper, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel={label} accessibilityValue={{ now: value, min, max }} accessibilityRole="adjustable"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
    >
      <PressableScale onPress={() => set(value - step)} disabled={value <= min} accessibilityLabel={`Diminuer ${label}`} style={[styles.stepBtn, value <= min && { opacity: 0.3 }]}>
        <Minus size={18} color={colors.text} />
      </PressableScale>
      <Text variant="subhead" style={{ minWidth: 70, textAlign: 'center' }}>{value}{suffix ? ` ${suffix}` : ''}</Text>
      <PressableScale onPress={() => set(value + step)} disabled={value >= max} accessibilityLabel={`Augmenter ${label}`} style={[styles.stepBtn, value >= max && { opacity: 0.3 }]}>
        <Plus size={18} color={colors.text} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  day: { flex: 1, aspectRatio: 1, maxWidth: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconCell: { width: 46, height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.md, borderWidth: 1, height: 52, paddingHorizontal: space.xs },
  stepBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
});
