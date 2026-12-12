import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Card, PressableScale, ProgressRing, Screen, StackHeader, Text } from '@/components/ui';
import { addDays, compareKeys, formatDayMonth } from '@/domain/dates';
import { weeklyReview } from '@/domain/stats';
import { useStatsInput } from '@/hooks/useDerived';
import { useToday } from '@/hooks/useToday';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Bilan hebdomadaire : généré à partir des données réelles, ton bienveillant. */
export default function ReviewScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const input = useStatsInput();
  const [offset, setOffset] = useState(0);
  const r = useMemo(() => weeklyReview(input, addDays(today, -7 * offset)), [input, today, offset]);
  const isCurrent = offset === 0;
  return (
    <Screen header={<StackHeader title="Bilan de la semaine" />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm }}>
        <PressableScale onPress={() => setOffset((o) => o + 1)} accessibilityLabel="Semaine précédente" hitSlop={10}><ChevronLeft size={22} color={colors.text} /></PressableScale>
        <Text variant="subhead">{isCurrent ? 'Cette semaine' : `Du ${formatDayMonth(r.weekStart)} au ${formatDayMonth(r.weekEnd)}`}</Text>
        <PressableScale onPress={() => setOffset((o) => Math.max(0, o - 1))} disabled={isCurrent} accessibilityLabel="Semaine suivante" hitSlop={10} style={{ opacity: isCurrent ? 0.25 : 1 }}><ChevronRight size={22} color={colors.text} /></PressableScale>
      </View>

      <Card style={{ alignItems: 'center', marginTop: space.lg, paddingVertical: space.xxl }}>
        <ProgressRing value={r.ratio} size={132} stroke={10}>
          <Text variant="hero" style={{ fontSize: 34 }}>{Math.round(r.ratio * 100)} %</Text>
        </ProgressRing>
        <Text variant="callout" tone="secondary" style={{ marginTop: space.md }}>{r.done} habitudes accomplies sur {r.due} prévues</Text>
        <Text variant="headline" center style={{ marginTop: space.lg, maxWidth: 320, fontSize: 20, lineHeight: 27 }}>{r.message}</Text>
      </Card>

      <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.sm }}>{isCurrent ? 'Cette semaine' : 'Cette semaine-là'}</Text>
      <Card padded={false}>
        {r.lines.length === 0 && r.challengeSteps === 0 ? (
          <Text tone="secondary" style={{ padding: space.lg }}>Aucune activité enregistrée. Chaque jour est une nouvelle occasion de grandir.</Text>
        ) : null}
        {r.lines.map((l, i) => (
          <View key={l.habitId} style={{ flexDirection: 'row', justifyContent: 'space-between', padding: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <Text variant="bodyMedium">{l.title}</Text>
            <Text variant="number">{l.count}</Text>
          </View>
        ))}
        {r.challengeSteps ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: space.md, borderTopWidth: r.lines.length ? 1 : 0, borderTopColor: colors.border }}>
            <Text variant="bodyMedium">Étapes de défi</Text>
            <Text variant="number">{r.challengeSteps}</Text>
          </View>
        ) : null}
        {r.challengesCompleted ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: space.md, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text variant="bodyMedium">Défis terminés</Text>
            <Text variant="number">{r.challengesCompleted}</Text>
          </View>
        ) : null}
      </Card>
      <Text variant="callout" tone="secondary" style={{ marginTop: space.lg }}>
        {r.xp} XP de régularité {compareKeys(r.weekEnd, today) > 0 ? 'pour l’instant' : 'cette semaine-là'}.
      </Text>
    </Screen>
  );
}
