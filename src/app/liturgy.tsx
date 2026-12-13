import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Chip, PressableScale, Screen, StackHeader, Text } from '@/components/ui';
import { compareKeys, diffDays, formatFullDate, formatLongDate } from '@/domain/dates';
import { celebrationOn, COLOR_HEX, COLOR_LABEL, liturgicalWindow, REGIONS, seasonFor, upcomingCelebrations } from '@/domain/liturgy';
import type { LiturgicalRegion } from '@/domain/types';
import { CHALLENGE_TEMPLATES } from '@/data/challenges';
import { useToday } from '@/hooks/useToday';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const RANK = { major: 'Jour liturgique majeur', sunday: 'Dimanche', solemnity: 'Solennité', feast: 'Fête', memorial: 'Mémoire' } as const;

export default function LiturgyScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const region = useAppStore((s) => s.preferences.liturgicalRegion);
  const update = useAppStore((s) => s.updatePreferences);
  const season = useMemo(() => seasonFor(today, region), [today, region]);
  const feast = celebrationOn(today, region);
  const upcoming = useMemo(() => upcomingCelebrations(today, 14, region).filter((c) => c.date !== today), [today, region]);
  const related = CHALLENGE_TEMPLATES.filter((t) => t.liturgicalWindow).map((t) => ({ t, w: liturgicalWindow(t.liturgicalWindow!, today, region) })).filter((x) => x.w.isOpen || diffDays(today, x.w.start) <= 45);
  const progress = Math.min(1, Math.max(0, (diffDays(season.start, today) + 1) / (diffDays(season.start, season.end) + 1)));

  return (
    <Screen header={<StackHeader title="Calendrier liturgique" />}>
      <View style={[styles.season, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.band, { backgroundColor: COLOR_HEX[season.color] }]} />
        <View style={{ padding: space.xl }}>
          <Text variant="overline" tone="secondary">{formatLongDate(today)}</Text>
          <Text variant="title" style={{ marginTop: 6 }}>{season.name}</Text>
          <Text variant="callout" tone="secondary" style={{ marginTop: 2 }}>{season.label} · couleur liturgique : {COLOR_LABEL[season.color].toLowerCase()}</Text>
          {feast ? <Text variant="bodyMedium" style={{ marginTop: space.md }}>{RANK[feast.rank]} — {feast.name}</Text> : null}
          <Text style={{ marginTop: space.md }} tone="secondary">{season.description}</Text>
          <PressableScale onPress={() => router.push('/readings')} style={[styles.readingsBtn, { borderColor: colors.border }]} accessibilityRole="button" testID="liturgy-readings">
            <Text variant="callout" tone="primary">Lire les lectures du jour</Text>
          </PressableScale>
          <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
            <View style={{ width: `${progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: COLOR_HEX[season.color] }} />
          </View>
          <Text variant="caption" tone="tertiary" style={{ marginTop: 6 }}>Du {formatFullDate(season.start)} au {formatFullDate(season.end)}</Text>
        </View>
      </View>

      {related.length ? (
        <>
          <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.sm }}>Défis de saison</Text>
          <View style={{ gap: space.xs }}>
            {related.map(({ t, w }) => (
              <PressableScale key={t.id} onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: `template:${t.id}` } })} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel={t.title}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyMedium">{t.title}</Text>
                  <Text variant="caption" tone={w.isOpen ? 'primary' : 'secondary'}>{w.isOpen ? `En ce moment · jusqu’au ${formatFullDate(w.end)}` : `À partir du ${formatFullDate(w.start)}`}</Text>
                </View>
              </PressableScale>
            ))}
          </View>
        </>
      ) : null}

      <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.sm }}>Prochaines célébrations</Text>
      <Card padded={false}>
        {upcoming.map((c, i) => (
          <View key={c.date + c.name} style={[styles.feast, { borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }]}>
            <View style={{ width: 54 }}>
              <Text variant="subhead">{Number(c.date.slice(8))}</Text>
              <Text variant="caption" tone="secondary">{MONTHS_SHORT[Number(c.date.slice(5, 7)) - 1]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium">{c.name}</Text>
              <Text variant="caption" tone="secondary">{RANK[c.rank]}{c.marian ? ' · fête mariale' : ''}{compareKeys(c.date, today) > 0 ? (diffDays(today, c.date) === 1 ? ' · demain' : ` · dans ${diffDays(today, c.date)} j`) : ''}</Text>
            </View>
          </View>
        ))}
      </Card>

      <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.xs }}>Calendrier local</Text>
      <Text variant="caption" tone="secondary" style={{ marginBottom: space.sm }}>Certaines fêtes (Épiphanie, Ascension, Fête-Dieu) et des saints propres varient selon les pays.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {(Object.keys(REGIONS) as LiturgicalRegion[]).map((r) => <Chip key={r} label={REGIONS[r].label} selected={region === r} onPress={() => update({ liturgicalRegion: r })} />)}
      </View>
      <Text variant="caption" tone="tertiary" style={{ marginTop: space.lg }}>
        Dates calculées selon les règles du calendrier romain (comput de Pâques, transferts). Pour les célébrations diocésaines, référez-vous à l’ordo de votre diocèse.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  readingsBtn: { marginTop: space.lg, borderWidth: 1, borderRadius: radius.md, paddingVertical: 11, alignItems: 'center' },
  season: { borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden', marginTop: space.sm },
  band: { height: 6 },
  track: { height: 4, borderRadius: 2, marginTop: space.lg, overflow: 'hidden' },
  row: { padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  feast: { flexDirection: 'row', alignItems: 'center', padding: space.md, gap: space.sm },
});
