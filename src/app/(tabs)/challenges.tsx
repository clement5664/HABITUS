import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Mountain, Plus, Trophy } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { ActiveChallengeCard, TemplateCard } from '@/components/challenges/ChallengeCards';
import { Card, EmptyState, PressableScale, Screen, Segmented, Text } from '@/components/ui';
import { challengeProgress } from '@/domain/challenges';
import { formatDayMonth, formatFullDate } from '@/domain/dates';
import { liturgicalWindow } from '@/domain/liturgy';
import type { ChallengeCategory, ChallengeTemplate } from '@/domain/types';
import { CHALLENGE_TEMPLATES } from '@/data/challenges';
import { IMAGES } from '@/data/images';
import { useToday } from '@/hooks/useToday';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Tab = 'discover' | 'mine' | 'done';

const SECTIONS: { cat: ChallengeCategory; title: string; caption: string }[] = [
  { cat: 'prayer', title: 'Prière', caption: 'Installer un rendez-vous quotidien' },
  { cat: 'bible', title: 'Parole de Dieu', caption: 'Lire, méditer, retenir' },
  { cat: 'spiritual', title: 'Vie intérieure', caption: 'Grandir dans la charité et la paix' },
];

export default function ChallengesScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('discover');
  const { userChallenges, challengeCompletions, region } = useAppStore(
    useShallow((s) => ({ userChallenges: s.userChallenges, challengeCompletions: s.challengeCompletions, region: s.preferences.liturgicalRegion })),
  );
  const mine = userChallenges.filter((u) => u.status === 'active' || u.status === 'paused');
  const done = userChallenges.filter((u) => u.status === 'completed' || u.status === 'abandoned');
  const activeTemplateIds = new Set(mine.map((u) => u.templateId).filter(Boolean));

  const liturgical = useMemo(() => {
    return CHALLENGE_TEMPLATES.filter((t) => t.liturgicalWindow)
      .map((t) => ({ t, w: liturgicalWindow(t.liturgicalWindow!, today, region) }))
      .sort((a, b) => (a.w.isOpen === b.w.isOpen ? a.w.start.localeCompare(b.w.start) : a.w.isOpen ? -1 : 1));
  }, [today, region]);
  const openLiturgical = liturgical.filter((l) => l.w.isOpen);
  const upcoming = liturgical.filter((l) => !l.w.isOpen);
  const cardWidth = Math.min(240, Math.max(200, (Math.min(width, 640) - space.lg * 2) * 0.62));

  const open = (t: ChallengeTemplate) => router.push({ pathname: '/challenge/[id]', params: { id: `template:${t.id}` } });

  return (
    <Screen tabs>
      <Text variant="hero" accessibilityRole="header" style={{ marginTop: space.xs }}>Défis</Text>
      <Text tone="secondary" style={{ marginTop: 4, marginBottom: space.lg }}>Quelques jours pour tenir une résolution, à ton rythme.</Text>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'discover', label: 'À découvrir' },
          { value: 'mine', label: `Mes défis${mine.length ? ` · ${mine.length}` : ''}` },
          { value: 'done', label: 'Terminés' },
        ]}
      />

      {tab === 'discover' && (
        <Animated.View entering={FadeIn.duration(250)}>
          {openLiturgical.map(({ t, w }) => (
            <PressableScale key={t.id} onPress={() => open(t)} scaleTo={0.985} style={styles.feature} accessibilityLabel={`${t.title}, disponible jusqu’au ${formatDayMonth(w.end)}`} testID={`feature-${t.id}`}>
              <Image source={IMAGES[t.image]} style={StyleSheet.absoluteFill} contentFit="cover" />
              <LinearGradient colors={['rgba(10,20,15,0.1)', 'rgba(10,20,15,0.82)']} style={StyleSheet.absoluteFill} />
              <View style={{ padding: space.xl, gap: 6 }}>
                <View style={[styles.featurePill, { backgroundColor: colors.accent }]}>
                  <Text variant="overline" color="#202720">Temps liturgique</Text>
                </View>
                <Text variant="title" color="#fff">{t.title}</Text>
                <Text variant="callout" color="rgba(255,255,255,0.82)">{t.subtitle}</Text>
                <Text variant="caption" color="rgba(255,255,255,0.7)" style={{ marginTop: 4 }}>
                  {activeTemplateIds.has(t.id) ? 'En cours' : `Encore ${w.remainingDays} jour${w.remainingDays > 1 ? 's' : ''} · jusqu’au ${formatDayMonth(w.end)}`}
                </Text>
              </View>
            </PressableScale>
          ))}

          {SECTIONS.map((sec) => (
            <View key={sec.cat} style={{ marginTop: space.xxl }}>
              <Text variant="headline">{sec.title}</Text>
              <Text variant="caption" tone="secondary" style={{ marginBottom: space.md }}>{sec.caption}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingRight: space.lg }} style={{ marginHorizontal: -space.lg, paddingLeft: space.lg }}>
                {CHALLENGE_TEMPLATES.filter((t) => t.category === sec.cat).map((t) => (
                  <TemplateCard key={t.id} t={t} width={cardWidth} onPress={() => open(t)} availability={activeTemplateIds.has(t.id) ? { open: true, label: 'En cours' } : undefined} />
                ))}
              </ScrollView>
            </View>
          ))}

          <View style={{ marginTop: space.xxl }}>
            <Text variant="headline">Au fil de l’année liturgique</Text>
            <Text variant="caption" tone="secondary" style={{ marginBottom: space.md }}>Proposés uniquement pendant leur période réelle</Text>
            <View style={{ gap: space.xs }}>
              {upcoming.map(({ t, w }) => (
                <PressableScale key={t.id} onPress={() => open(t)} scaleTo={0.99} style={[styles.upcoming, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel={`${t.title}, à partir du ${formatFullDate(w.start)}`}>
                  <Image source={IMAGES[t.image]} style={styles.upImg} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyMedium" numberOfLines={1}>{t.title}</Text>
                    <Text variant="caption" tone="secondary">À partir du {formatFullDate(w.start)}</Text>
                  </View>
                </PressableScale>
              ))}
            </View>
          </View>

          <PressableScale onPress={() => router.push('/challenge/new')} style={[styles.createCard, { borderColor: colors.borderStrong }]} accessibilityLabel="Créer mon propre défi" testID="create-challenge">
            <View style={[styles.createIcon, { backgroundColor: colors.primarySoft }]}><Plus size={20} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text variant="subhead">Créer mon propre défi</Text>
              <Text variant="caption" tone="secondary">Ta résolution, ta durée, ton rythme.</Text>
            </View>
          </PressableScale>
        </Animated.View>
      )}

      {tab === 'mine' && (
        <Animated.View entering={FadeIn.duration(250)} style={{ gap: space.md, marginTop: space.xl }}>
          {mine.length === 0 ? (
            <Card>
              <EmptyState icon={<Mountain size={22} color={colors.primary} />} title="Aucun défi en cours" message="Choisis un défi qui te ressemble, ou crée le tien." action="Découvrir" onAction={() => setTab('discover')} />
            </Card>
          ) : (
            mine.map((uc) => (
              <ActiveChallengeCard key={uc.id} uc={uc} completions={challengeCompletions} today={today} onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: uc.id } })} />
            ))
          )}
        </Animated.View>
      )}

      {tab === 'done' && (
        <Animated.View entering={FadeIn.duration(250)} style={{ gap: space.xs, marginTop: space.xl }}>
          {done.length === 0 ? (
            <Card>
              <EmptyState icon={<Trophy size={22} color={colors.primary} />} title="Bientôt ici" message="Tes défis terminés apparaîtront ici, comme autant de promesses tenues." />
            </Card>
          ) : (
            done.map((uc) => {
              const p = challengeProgress(uc, challengeCompletions, today);
              return (
                <PressableScale key={uc.id} onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: uc.id } })} style={[styles.upcoming, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel={uc.title}>
                  <Image source={IMAGES[uc.image]} style={styles.upImg} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyMedium" numberOfLines={1}>{uc.title}</Text>
                    <Text variant="caption" tone="secondary">
                      {uc.status === 'completed' ? `Terminé le ${uc.completedAt ? formatFullDate(uc.completedAt.slice(0, 10)) : ''}` : `Arrêté · ${p.completed} étape${p.completed > 1 ? 's' : ''}`}
                    </Text>
                  </View>
                  <Text variant="callout" tone="accent">{p.xpEarned} XP</Text>
                </PressableScale>
              );
            })
          )}
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  feature: { height: 260, borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end', marginTop: space.xl },
  featurePill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 4 },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, paddingRight: space.md, borderRadius: radius.lg, borderWidth: 1 },
  upImg: { width: 52, height: 52, borderRadius: 12 },
  createCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', marginTop: space.xxl },
  createIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
