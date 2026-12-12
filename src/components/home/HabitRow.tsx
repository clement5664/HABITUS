import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Clock } from 'lucide-react-native';
import type { Habit } from '@/domain/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Checkbox } from '../ui/Checkbox';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

export interface HabitRowProps {
  habit: Habit;
  done: boolean;
  index: number;
  occurrences: number;
  onToggle: () => void;
  onLongPress?: () => void;
}

export function HabitRow({ habit, done, index, occurrences, onToggle, onLongPress }: HabitRowProps) {
  const { colors } = useTheme();
  const subtitle = [habit.description, occurrences > 1 ? `${index + 1}/${occurrences}` : null].filter(Boolean).join(' · ');
  return (
    <Animated.View layout={LinearTransition.springify().damping(20)}>
      <PressableScale
        testID={`habit-${habit.title}`}
        onPress={onToggle}
        onLongPress={onLongPress}
        delayLongPress={350}
        scaleTo={0.985}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`${habit.title}${occurrences > 1 ? `, ${index + 1} sur ${occurrences}` : ''}, ${habit.xpReward} XP`}
        accessibilityHint={done ? 'Touchez pour annuler la validation. Appui long pour modifier.' : 'Touchez pour valider. Appui long pour modifier.'}
        style={[styles.row, { backgroundColor: colors.surface, borderColor: done ? colors.primarySoft : colors.border }]}
      >
        <View style={[styles.iconTile, { backgroundColor: done ? colors.primary : colors.primarySoft }]}>
          <Icon name={habit.icon} size={20} color={done ? colors.onPrimary : colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyMedium" numberOfLines={2} style={done ? { color: colors.textSecondary } : undefined}>{habit.title}</Text>
          <View style={styles.meta}>
            {habit.reminderTime ? (
              <View style={styles.metaItem}>
                <Clock size={12} color={colors.textTertiary} />
                <Text variant="caption" tone="tertiary">{habit.reminderTime}</Text>
              </View>
            ) : null}
            {subtitle ? <Text variant="caption" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>{subtitle}</Text> : null}
          </View>
        </View>
        {done ? (
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
            <Text variant="caption" tone="accent" style={{ fontFamily: 'Inter_600SemiBold' }}>+{habit.xpReward}</Text>
          </Animated.View>
        ) : (
          <Text variant="caption" tone="tertiary">{habit.xpReward} XP</Text>
        )}
        <Checkbox checked={done} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md, borderRadius: radius.lg, borderWidth: 1, minHeight: 68 },
  iconTile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});
