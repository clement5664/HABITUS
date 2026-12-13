import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Circle } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, Card, Icon, Screen, StackHeader, Text, TextField } from '@/components/ui';
import { addDays, compareKeys, formatFullDate, formatLongDate, isDateKey } from '@/domain/dates';
import { MAX_BACKFILL_DAYS } from '@/domain/engine';
import { celebrationOn, seasonFor } from '@/domain/liturgy';
import { occurrencesOnHistorical } from '@/domain/schedule';
import { useToday } from '@/hooks/useToday';
import { haptics } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { toast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Détail d'une journée : uniquement ce qui a réellement été enregistré. */
export default function DayDetail() {
  const { colors } = useTheme();
  const { date } = useLocalSearchParams<{ date: string }>();
  const today = useToday();
  const s = useAppStore(useShallow((st) => ({
    habits: st.habits, completions: st.completions, challengeCompletions: st.challengeCompletions, userChallenges: st.userChallenges,
    ledger: st.ledger, journal: st.journal, region: st.preferences.liturgicalRegion, weekStartsOn: st.preferences.weekStartsOn,
    toggle: st.toggleHabit, saveJournal: st.saveJournal,
  })));
  const valid = !!date && isDateKey(date) && compareKeys(date, today) <= 0;
  const entry = s.journal.find((j) => j.entryDate === date);
  const [note, setNote] = useState(entry?.content ?? '');
  const data = useMemo(() => {
    if (!valid) return null;
    const dayCompl = s.completions.filter((c) => c.occurrenceDate === date);
    const planned = s.habits
      .map((h) => ({ h, occ: occurrencesOnHistorical(h, date!, s.completions, s.weekStartsOn), done: dayCompl.filter((c) => c.habitId === h.id) }))
      .filter((x) => x.occ > 0 || x.done.length > 0)
      .sort((a, b) => a.h.sortOrder - b.h.sortOrder);
    const steps = s.challengeCompletions.filter((c) => c.completionDate === date).map((c) => ({ c, uc: s.userChallenges.find((u) => u.id === c.userChallengeId) }));
    const xp = s.ledger.filter((t) => t.date === date).reduce((a, t) => a + t.amount, 0);
    return { planned, steps, xp: Math.max(0, xp) };
  }, [valid, date, s.habits, s.completions, s.challengeCompletions, s.userChallenges, s.ledger, s.weekStartsOn]);

  if (!valid || !data) return <Screen header={<StackHeader title="Journée" modal />}><Text tone="secondary" center style={{ marginTop: space.xxl }}>Date indisponible.</Text></Screen>;
  const editable = compareKeys(date!, addDays(today, -MAX_BACKFILL_DAYS)) >= 0;
  const feast = celebrationOn(date!, s.region);
  const season = seasonFor(date!, s.region);

  return (
    <Screen header={<StackHeader title={date === today ? 'Aujourd’hui' : formatFullDate(date!)} modal />}>
      <Text variant="title" style={{ marginTop: space.sm }}>{formatLongDate(date!)}</Text>
      <Text variant="callout" tone="secondary" style={{ marginTop: 2 }}>{feast ? feast.name : season.label}</Text>

      <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.lg }}>
        <Card style={{ flex: 1 }}><Text variant="caption" tone="secondary">Habitudes</Text><Text variant="headline" style={{ marginTop: 4 }}>{data.planned.reduce((a, x) => a + x.done.length, 0)} / {data.planned.reduce((a, x) => a + Math.max(x.occ, x.done.length), 0)}</Text></Card>
        <Card style={{ flex: 1 }}><Text variant="caption" tone="secondary">Étapes de défi</Text><Text variant="headline" style={{ marginTop: 4 }}>{data.steps.length}</Text></Card>
        <Card style={{ flex: 1 }}><Text variant="caption" tone="secondary">XP gagnés</Text><Text variant="headline" tone="accent" style={{ marginTop: 4 }}>{data.xp}</Text></Card>
      </View>

      <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.sm }}>Habitudes</Text>
      {data.planned.length === 0 ? <Text tone="secondary">Aucune habitude n’était prévue ce jour-là.</Text> : (
        <Card padded={false}>
          {data.planned.map(({ h, occ, done }, i) => {
            const count = Math.max(occ, done.length);
            return Array.from({ length: count }, (_, k) => {
              const isDone = done.some((c) => c.occurrenceIndex === k);
              return (
                <View key={`${h.id}-${k}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderTopWidth: i + k ? 1 : 0, borderTopColor: colors.border }}>
                  <Icon name={h.icon} size={18} color={colors.textSecondary} />
                  <Text variant="bodyMedium" style={{ flex: 1 }}>{h.title}{count > 1 ? ` (${k + 1}/${count})` : ''}</Text>
                  {editable ? (
                    <Button size="sm" variant={isDone ? 'secondary' : 'primary'} label={isDone ? 'Fait' : 'Rattraper'} onPress={() => {
                      const r = s.toggle(h.id, date!, k);
                      if (!r.ok) toast(r.error, 'error'); else haptics.light();
                    }} />
                  ) : isDone ? <Check size={18} color={colors.primary} /> : <Circle size={18} color={colors.borderStrong} />}
                </View>
              );
            });
          })}
        </Card>
      )}
      {editable && date !== today ? <Text variant="caption" tone="tertiary" style={{ marginTop: space.xs }}>Tu peux rattraper un oubli de la veille. Au-delà, l’historique est figé.</Text> : null}

      {data.steps.length ? (
        <>
          <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.sm }}>Défis avancés</Text>
          <Card padded={false}>
            {data.steps.map(({ c, uc }, i) => (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Check size={18} color={colors.primary} />
                <Text variant="bodyMedium" style={{ flex: 1 }}>{uc?.title ?? 'Défi'}</Text>
                <Text variant="caption" tone="accent">+{c.xpAwarded} XP</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <Text variant="headline" style={{ marginTop: space.xxl }}>Carnet</Text>
      <TextField
        multiline
        value={note}
        onChangeText={setNote}
        maxLength={4000}
        placeholder="Une grâce reçue, une intention, une parole qui t’a marqué…"
        style={{ marginTop: space.sm, minHeight: 120 }}
        accessibilityLabel="Note personnelle du jour"
      />
      <Button label="Enregistrer la note" variant="secondary" style={{ marginTop: space.sm }} onPress={() => { s.saveJournal(date!, note); toast(note.trim() ? 'Note enregistrée' : 'Note supprimée'); }} />
      <Text variant="caption" tone="tertiary" style={{ marginTop: space.xs }}>Ton carnet est privé : il n’est visible que par toi.</Text>
      <Button label="Lire les lectures de ce jour" variant="ghost" style={{ marginTop: space.lg }} onPress={() => router.push({ pathname: '/readings', params: { date: date! } })} testID="day-readings" />
    </Screen>
  );
}
