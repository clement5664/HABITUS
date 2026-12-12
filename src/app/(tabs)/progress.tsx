import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Flame, Info } from 'lucide-react-native';
import { BarChart, HBarList, LineChart, type Datum } from '@/components/charts/Charts';
import { MonthHeatmap } from '@/components/charts/MonthHeatmap';
import { BadgeMedal } from '@/components/BadgeMedal';
import { Card, PressableScale, ProgressBar, Screen, SectionHeader, Segmented, Text } from '@/components/ui';
import { BADGES } from '@/domain/badges';
import { addDays, compareKeys, formatDayMonth, parseKey, weekdayShort } from '@/domain/dates';
import { activeDays, CATEGORY_LABEL, categoryBreakdown, dayStats, prayersPerMonth, type DayStat } from '@/domain/stats';
import { streakSeries } from '@/domain/streaks';
import { useOverview, useStatsInput, useXp } from '@/hooks/useDerived';
import { useToday } from '@/hooks/useToday';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Range = '7' | '30' | '90' | '365';
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export default function ProgressScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const input = useStatsInput();
  const ov = useOverview(today);
  const xp = useXp();
  const badges = useAppStore((s) => s.badges);
  const [range, setRange] = useState<Range>('7');
  const t = parseKey(today);
  const [cursor, setCursor] = useState({ y: t.getFullYear(), m: t.getMonth() });

  // Une seule passe de calcul sur 1 an, réutilisée par tous les graphiques
  const yearStats = useMemo(() => dayStats(input, addDays(today, -364), today), [input, today]);
  const statMap = useMemo(() => {
    const m = new Map<string, DayStat>(yearStats.map((s) => [s.date, s]));
    // le calendrier peut remonter au-delà d'un an
    const first = `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}-01`;
    if (compareKeys(first, addDays(today, -364)) < 0) {
      for (const s of dayStats(input, first, addDays(first, 41))) m.set(s.date, s);
    }
    return m;
  }, [yearStats, input, cursor, today]);

  const n = Number(range);
  const slice = yearStats.slice(-n);

  const buckets = useMemo(() => {
    // 7 / 30 j : par jour · 90 j : par semaine · 1 an : par mois
    if (n <= 30) {
      return slice.map((s) => ({ key: s.date, label: n === 7 ? weekdayShort(parseKey(s.date).getDay()) : String(parseKey(s.date).getDate()), detail: formatDayMonth(s.date), done: s.done, due: s.due }));
    }
    if (n === 90) {
      const out: { key: string; label: string; detail: string; done: number; due: number }[] = [];
      for (let i = 0; i < slice.length; i += 7) {
        const w = slice.slice(i, i + 7);
        out.push({ key: w[0].date, label: String(parseKey(w[0].date).getDate()), detail: `Semaine du ${formatDayMonth(w[0].date)}`, done: w.reduce((a, b) => a + b.done, 0), due: w.reduce((a, b) => a + b.due, 0) });
      }
      return out;
    }
    const map = new Map<string, { key: string; label: string; detail: string; done: number; due: number }>();
    for (const s of slice) {
      const k = s.date.slice(0, 7);
      const d = parseKey(s.date);
      const b = map.get(k) ?? { key: k, label: MONTHS_SHORT[d.getMonth()].slice(0, 3), detail: `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`, done: 0, due: 0 };
      b.done += s.done;
      b.due += s.due;
      map.set(k, b);
    }
    return [...map.values()];
  }, [slice, n]);

  // Ne jamais inventer : on ne trace qu'à partir du premier jour où des habitudes existaient.
  const firstDataIdx = buckets.findIndex((b) => b.due > 0);
  const realBuckets = firstDataIdx < 0 ? [] : buckets.slice(firstDataIdx);
  const doneData: Datum[] = realBuckets.map((b) => ({ key: b.key, label: b.label, value: b.done, detail: b.detail }));
  const rateData: Datum[] = realBuckets.map((b) => ({ key: b.key, label: b.label, value: b.due ? Math.round((b.done / b.due) * 100) : 0, detail: b.detail }));
  const streak = useMemo(() => {
    const days = activeDays(input);
    const from = addDays(today, -(n - 1));
    const s = streakSeries(days, from, today);
    const first = s.findIndex((x) => x.value > 0);
    return (first < 0 ? s.slice(-7) : s.slice(first)).map((x) => ({ key: x.date, label: formatDayMonth(x.date), value: x.value, detail: formatDayMonth(x.date) }));
  }, [input, today, n]);
  const cats = useMemo(() => categoryBreakdown(input, addDays(today, -(n - 1)), today).map((c) => ({ key: c.category, label: CATEGORY_LABEL[c.category], value: c.count })), [input, today, n]);
  const prayers = useMemo(() => {
    const all = prayersPerMonth(input, 6, today);
    const first = all.findIndex((p) => p.count > 0);
    return (first < 0 ? [] : all.slice(first)).map((p) => {
      const [y, m] = p.month.split('-').map(Number);
      return { key: p.month, label: MONTHS_SHORT[m - 1], value: p.count, detail: `${MONTHS_SHORT[m - 1]} ${y}` };
    });
  }, [input, today]);
  const periodDone = slice.reduce((a, b) => a + b.done, 0);
  const periodDue = slice.reduce((a, b) => a + b.due, 0);

  const owned = new Set(badges.map((b) => b.badgeId));
  const canNext = cursor.y < t.getFullYear() || (cursor.y === t.getFullYear() && cursor.m < t.getMonth());

  return (
    <Screen tabs>
      <Text variant="hero" accessibilityRole="header" style={{ marginTop: space.xs }}>Progrès</Text>
      <Text tone="secondary" style={{ marginTop: 4, marginBottom: space.lg }}>Ta régularité, jour après jour.</Text>

      {/* Niveau */}
      <PressableScale onPress={() => router.push('/xp-history')} scaleTo={0.99} style={[styles.level, { backgroundColor: colors.primary }]} accessibilityLabel={`Niveau ${xp.level}, ${xp.name}, ${xp.xp} XP. Voir l’historique des XP.`} testID="level-card">
        <View style={styles.levelTop}>
          <View style={[styles.levelBadge, { borderColor: colors.accent }]}>
            <Text variant="headline" color={colors.accent}>{xp.level}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="overline" color={colors.accent}>Niveau {xp.level}</Text>
            <Text variant="title" color={colors.onPrimary} style={{ fontSize: 26 }}>{xp.name}</Text>
          </View>
          <ChevronRight size={20} color={colors.onPrimary} style={{ opacity: 0.6 }} />
        </View>
        <ProgressBar value={xp.ratio} height={6} color={colors.accent} track="rgba(247,245,239,0.16)" style={{ marginTop: space.lg }} label="Progression vers le niveau suivant" />
        <View style={styles.levelBottom}>
          <Text variant="callout" color={colors.onPrimary}>{xp.xp.toLocaleString('fr-FR')} XP</Text>
          <Text variant="callout" color={colors.onPrimary} style={{ opacity: 0.7 }}>{(xp.nextThreshold - xp.xp).toLocaleString('fr-FR')} XP avant le niveau {xp.level + 1}</Text>
        </View>
      </PressableScale>
      <View style={styles.note}>
        <Info size={13} color={colors.textTertiary} />
        <Text variant="caption" tone="tertiary" style={{ flex: 1 }}>Les XP récompensent la régularité. Ils ne mesurent pas la sainteté.</Text>
      </View>

      {/* Chiffres clés */}
      <View style={styles.grid}>
        <Tile label="Série actuelle" value={`${ov.currentStreak} j`} icon={<Flame size={14} color={colors.accent} fill={colors.accent} />} />
        <Tile label="Meilleure série" value={`${ov.bestStreak} j`} />
        <Tile label="Habitudes accomplies" value={String(ov.habitsCompleted)} />
        <Tile label="Défis terminés" value={String(ov.challengesCompleted)} />
      </View>

      {/* Calendrier */}
      <SectionHeader title="Calendrier" />
      <Card>
        <MonthHeatmap
          year={cursor.y}
          month={cursor.m}
          stats={statMap}
          today={today}
          canNext={canNext}
          weekStartsOn={input.weekStartsOn}
          onPrev={() => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))}
          onNext={() => canNext && setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))}
          onSelect={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })}
        />
      </Card>

      {/* Graphiques */}
      <SectionHeader title="Évolution" />
      <Segmented<Range> value={range} onChange={setRange} options={[{ value: '7', label: '7 j' }, { value: '30', label: '30 j' }, { value: '90', label: '90 j' }, { value: '365', label: '1 an' }]} />
      <Text variant="callout" tone="secondary" style={{ marginTop: space.md }}>
        {periodDue ? `${periodDone} habitudes accomplies sur ${periodDue} prévues · ${Math.round((periodDone / periodDue) * 100)} %` : 'Pas encore de données sur cette période.'}
      </Text>

      <ChartCard title="Habitudes accomplies" caption={n <= 30 ? 'Par jour' : n === 90 ? 'Par semaine' : 'Par mois'}>
        {doneData.length ? <BarChart data={doneData} maxLabels={n === 7 ? 7 : 6} /> : <Empty />}
      </ChartCard>
      <ChartCard title={n === 365 ? 'Progression mensuelle' : 'Taux de réalisation'} caption="Part des habitudes prévues accomplies">
        {rateData.length > 1 ? <LineChart data={rateData} unit=" %" /> : <Empty />}
      </ChartCard>
      <ChartCard title="Évolution de la série" caption="Jours consécutifs avec au moins une habitude ou une étape de défi">
        {streak.some((s) => s.value > 0) ? <LineChart data={streak} unit=" j" /> : <Empty />}
      </ChartCard>
      <ChartCard title="Répartition par catégorie" caption="Habitudes accomplies sur la période">
        {cats.length ? <HBarList data={cats} /> : <Empty />}
      </ChartCard>
      <ChartCard title="Prières par mois" caption="Six derniers mois">
        {prayers.length ? <BarChart data={prayers} /> : <Empty />}
      </ChartCard>

      {/* Bilan & badges */}
      <PressableScale onPress={() => router.push('/review')} scaleTo={0.99} style={[styles.reviewCard, { backgroundColor: colors.primarySoft }]} accessibilityLabel="Bilan de la semaine">
        <View style={{ flex: 1 }}>
          <Text variant="subhead">Bilan de la semaine</Text>
          <Text variant="caption" tone="secondary">Un regard bienveillant sur tes sept derniers jours</Text>
        </View>
        <ChevronRight size={20} color={colors.primary} />
      </PressableScale>

      <SectionHeader title="Badges" action={`${owned.size}/${BADGES.length}`} onAction={() => router.push('/badges')} />
      <PressableScale onPress={() => router.push('/badges')} scaleTo={0.99} accessibilityLabel="Voir tous les badges">
        <Card style={styles.badgeRow}>
          {BADGES.slice(0, 4).map((b) => <BadgeMedal key={b.id} badge={b} unlocked={owned.has(b.id)} size={62} />)}
        </Card>
      </PressableScale>
    </Screen>
  );
}

function Tile({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]} accessible accessibilityLabel={`${label} : ${value}`}>
      <Text variant="caption" tone="secondary">{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
        {icon}
        <Text variant="headline" style={{ fontSize: 26, lineHeight: 30 }}>{value}</Text>
      </View>
    </View>
  );
}

function ChartCard({ title, caption, children }: { title: string; caption?: string; children: React.ReactNode }) {
  return (
    <Card style={{ marginTop: space.md }}>
      <Text variant="subhead">{title}</Text>
      {caption ? <Text variant="caption" tone="secondary" style={{ marginBottom: space.md }}>{caption}</Text> : null}
      {children}
    </Card>
  );
}

function Empty() {
  return <Text variant="callout" tone="tertiary" style={{ paddingVertical: space.lg }}>Pas encore assez de données. Elles apparaîtront au fil des jours.</Text>;
}

const styles = StyleSheet.create({
  level: { borderRadius: radius.xl, padding: space.xl },
  levelTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  levelBadge: { width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  levelBottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm, gap: space.sm, flexWrap: 'wrap' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.sm, paddingHorizontal: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.lg },
  tile: { flexBasis: '48%', flexGrow: 1, padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  reviewCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, marginTop: space.xxl },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-around' },
});
