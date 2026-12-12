import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Card, Screen, StackHeader, Text } from '@/components/ui';
import { formatFullDate } from '@/domain/dates';
import { LEVEL_NAMES, thresholdForLevel } from '@/domain/xp';
import type { XpSourceType } from '@/domain/types';
import { useXp } from '@/hooks/useDerived';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const LABEL: Record<XpSourceType, string> = {
  habit_completion: 'Habitude validée',
  habit_reversal: 'Validation annulée',
  challenge_step: 'Étape de défi',
  challenge_step_reversal: 'Étape annulée',
  challenge_bonus: 'Défi terminé',
};

/** Historique transparent des XP (chaque crédit et chaque annulation). */
export default function XpHistory() {
  const { colors } = useTheme();
  const ledger = useAppStore((s) => s.ledger);
  const habits = useAppStore((s) => s.habits);
  const ucs = useAppStore((s) => s.userChallenges);
  const xp = useXp();
  const items = useMemo(() => [...ledger].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 150), [ledger]);
  const nameFor = (key: string) => {
    const [kind, id] = key.split(':');
    if (kind === 'habit') return habits.find((h) => h.id === id)?.title;
    return ucs.find((u) => u.id === id)?.title;
  };
  return (
    <Screen header={<StackHeader title="XP et niveaux" />}>
      <Card style={{ marginTop: space.sm }}>
        <Text variant="overline" tone="secondary">Paliers</Text>
        {LEVEL_NAMES.map((n, i) => (
          <View key={n} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, opacity: xp.level >= i + 1 ? 1 : 0.5 }}>
            <Text variant="bodyMedium">{i + 1}. {n}</Text>
            <Text variant="callout" tone="secondary">{thresholdForLevel(i + 1).toLocaleString('fr-FR')} XP</Text>
          </View>
        ))}
        <Text variant="caption" tone="tertiary" style={{ marginTop: space.sm }}>
          Les niveaux reflètent la régularité de tes habitudes. Ils ne disent rien de ta valeur ni de ta proximité avec Dieu.
        </Text>
      </Card>
      <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.sm }}>Historique</Text>
      {items.length === 0 ? <Text tone="secondary">Aucune transaction pour l’instant.</Text> : (
        <Card padded={false}>
          {items.map((t, i) => (
            <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', padding: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Text variant="callout">{LABEL[t.sourceType]}</Text>
                <Text variant="caption" tone="secondary" numberOfLines={1}>{nameFor(t.sourceKey) ?? '—'} · {formatFullDate(t.date)}</Text>
              </View>
              <Text variant="number" color={t.amount < 0 ? colors.textSecondary : colors.accent}>{t.amount > 0 ? '+' : ''}{t.amount}</Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
