import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react-native';
import { Button, Card, EmptyState, Icon, PressableScale, Screen, StackHeader, Text } from '@/components/ui';
import { frequencyLabel } from '@/domain/schedule';
import { haptics } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Gestion : réordonner, désactiver, modifier, supprimer. */
export default function HabitsScreen() {
  const { colors } = useTheme();
  const habits = useAppStore((s) => s.habits);
  const reorder = useAppStore((s) => s.reorderHabits);
  const setActive = useAppStore((s) => s.setHabitActive);
  const list = habits.filter((h) => !h.archivedOn).sort((a, b) => a.sortOrder - b.sortOrder);

  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    const ids = list.map((h) => h.id);
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    haptics.selection();
    reorder(ids);
  };

  return (
    <Screen header={<StackHeader title="Mes habitudes" right={<PressableScale onPress={() => router.push('/habit/new')} accessibilityLabel="Ajouter une habitude" hitSlop={10}><Plus size={22} color={colors.primary} /></PressableScale>} />}>
      <Text tone="secondary" style={{ marginTop: space.sm, marginBottom: space.lg }}>
        Touchez une habitude pour la modifier. Désactivée, elle disparaît de ta journée sans perdre son historique.
      </Text>
      {list.length === 0 ? (
        <Card><EmptyState title="Aucune habitude" message="Commence par une ou deux habitudes simples." action="Ajouter une habitude" onAction={() => router.push('/habit/new')} /></Card>
      ) : (
        <View style={{ gap: space.xs }}>
          {list.map((h, i) => (
            <Animated.View key={h.id} layout={LinearTransition.springify().damping(20)}>
              <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border, opacity: h.isActive ? 1 : 0.6 }]}>
                <View style={styles.order}>
                  <PressableScale onPress={() => move(i, -1)} disabled={i === 0} accessibilityLabel={`Monter ${h.title}`} hitSlop={6} style={{ opacity: i === 0 ? 0.25 : 1 }}>
                    <ArrowUp size={16} color={colors.textSecondary} />
                  </PressableScale>
                  <PressableScale onPress={() => move(i, 1)} disabled={i === list.length - 1} accessibilityLabel={`Descendre ${h.title}`} hitSlop={6} style={{ opacity: i === list.length - 1 ? 0.25 : 1 }}>
                    <ArrowDown size={16} color={colors.textSecondary} />
                  </PressableScale>
                </View>
                <PressableScale onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id } })} scaleTo={0.99} style={styles.main} accessibilityLabel={`Modifier ${h.title}`}>
                  <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><Icon name={h.icon} size={18} color={colors.primary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyMedium" numberOfLines={1}>{h.title}</Text>
                    <Text variant="caption" tone="secondary" numberOfLines={1}>
                      {frequencyLabel(h.frequency)}{h.timesPerDay > 1 ? ` · ${h.timesPerDay}×/jour` : ''} · {h.xpReward} XP{h.reminderEnabled && h.reminderTime ? ` · ${h.reminderTime}` : ''}
                    </Text>
                  </View>
                </PressableScale>
                <Switch
                  value={h.isActive}
                  onValueChange={(v) => { haptics.selection(); setActive(h.id, v); }}
                  accessibilityLabel={`${h.isActive ? 'Désactiver' : 'Activer'} ${h.title}`}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor="#fff"
                  {...({ activeThumbColor: '#FFFFFF' } as object)}
                />
              </View>
            </Animated.View>
          ))}
        </View>
      )}
      <Button label="Ajouter une habitude" variant="secondary" icon={<Plus size={18} color={colors.text} />} onPress={() => router.push('/habit/new')} style={{ marginTop: space.xl }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.sm, paddingLeft: space.xs, paddingRight: space.md, borderRadius: radius.lg, borderWidth: 1 },
  order: { gap: 6, paddingHorizontal: 4 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
