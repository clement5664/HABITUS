import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Bell, BookOpen, ChevronRight, CloudOff, Flame, Plus, Quote, Settings2 } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { DayCard } from '@/components/home/DayCard';
import { HabitRow } from '@/components/home/HabitRow';
import { ActiveChallengeCard } from '@/components/challenges/ChallengeCards';
import { Button, Card, EmptyState, PressableScale, Screen, SectionHeader, Text } from '@/components/ui';
import { formatLongDate, weekdayOf } from '@/domain/dates';
import { celebrationOn, COLOR_HEX, seasonFor } from '@/domain/liturgy';
import { verseOfTheDay } from '@/data/verses';
import { useOverview, useTodayPlan } from '@/hooks/useDerived';
import { useDailyQuote, useReadingsHousekeeping } from '@/hooks/useDailyReadings';
import { useToday } from '@/hooks/useToday';
import { haptics } from '@/services/haptics';
import { celebrateDayIfNeeded, useAppStore } from '@/store/useAppStore';
import { useNetwork } from '@/store/useNetwork';
import { toast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Bonne nuit';
  if (h < 18) return 'Bonjour';
  return 'Bonsoir';
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const { profile, mode, region, userChallenges, challengeCompletions, toggleHabit } = useAppStore(
    useShallow((s) => ({
      profile: s.profile,
      mode: s.mode,
      region: s.preferences.liturgicalRegion,
      userChallenges: s.userChallenges,
      challengeCompletions: s.challengeCompletions,
      toggleHabit: s.toggleHabit,
    })),
  );
  const online = useNetwork((s) => s.online);
  const plan = useTodayPlan(today);
  const ov = useOverview(today);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const season = useMemo(() => seasonFor(today, region), [today, region]);
  const feast = useMemo(() => celebrationOn(today, region), [today, region]);
  // Parole du jour : citation de l'Évangile du jour (AELF) ; verset de la bibliothèque seulement si les lectures sont indisponibles.
  const daily = useDailyQuote(today);
  useReadingsHousekeeping(today);
  const verse = useMemo(() => verseOfTheDay(today, season.id), [today, season.id]);
  const activeChallenges = userChallenges.filter((u) => u.status === 'active' || u.status === 'paused');
  const mainChallenge = activeChallenges.find((u) => u.status === 'active') ?? activeChallenges[0];

  const onToggle = (habitId: string, index: number, wasDone: boolean) => {
    const res = toggleHabit(habitId, today, index);
    if (!res.ok) {
      haptics.warning();
      toast(res.error, 'error');
      return;
    }
    if (res.completed) {
      haptics.light();
      if (res.xp > 0) toast(`+${res.xp} XP · un pas de plus`, 'xp');
      // Toutes les habitudes faites ? petite célébration discrète (une fois par jour)
      const after = plan.done + 1;
      if (!wasDone && after === plan.total && plan.total > 0) {
        haptics.success();
        setCelebrateKey((k) => k + 1);
        celebrateDayIfNeeded(today);
      }
    } else {
      haptics.selection();
    }
  };

  const isSunday = weekdayOf(today) === 0;

  return (
    <Screen tabs>
      {/* En-tête */}
      <View style={styles.header}>
        <Text variant="overline" tone="secondary" style={{ flex: 1 }}>{formatLongDate(today)}</Text>
        <View style={styles.headerActions}>
          <PressableScale onPress={() => router.push('/progress')} accessibilityLabel={`Série actuelle : ${ov.currentStreak} jour${ov.currentStreak > 1 ? 's' : ''} consécutif${ov.currentStreak > 1 ? 's' : ''}`} style={[styles.streak, { backgroundColor: colors.accentSoft }]} testID="streak">
            <Flame size={16} color={colors.accent} fill={ov.currentStreak > 0 ? colors.accent : 'transparent'} strokeWidth={1.8} />
            <Text variant="number" style={{ fontSize: 14 }}>{ov.currentStreak}</Text>
          </PressableScale>
          <PressableScale onPress={() => router.push('/reminders')} accessibilityLabel="Rappels et notifications" style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Bell size={18} color={colors.text} strokeWidth={1.7} />
          </PressableScale>
          <PressableScale onPress={() => router.push('/profile')} accessibilityLabel="Profil" style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text variant="subhead" color={colors.onPrimary}>{profile.avatarEmoji || (profile.firstName?.[0]?.toUpperCase() ?? 'H')}</Text>
          </PressableScale>
        </View>
      </View>
      <Text variant="hero" accessibilityRole="header" testID="greeting" style={{ marginBottom: space.lg }}>
        {greeting()}{profile.firstName ? ` ${profile.firstName}` : ''}
      </Text>

      {mode === 'demo' ? (
        <PressableScale onPress={() => router.push('/settings')} style={[styles.banner, { backgroundColor: colors.accentSoft }]} accessibilityLabel="Mode démonstration. Ouvrir les réglages pour quitter ou réinitialiser la démo.">
          <Text variant="caption" style={{ fontFamily: 'Inter_600SemiBold' }}>Mode démo</Text>
          <Text variant="caption" tone="secondary" style={{ flex: 1 }}>Données d’exemple, séparées de tes données réelles.</Text>
          <Settings2 size={14} color={colors.textSecondary} />
        </PressableScale>
      ) : null}
      {!online ? (
        <View style={[styles.banner, { backgroundColor: colors.surfaceAlt }]} accessibilityLiveRegion="polite">
          <CloudOff size={14} color={colors.textSecondary} />
          <Text variant="caption" tone="secondary">Hors connexion — tes validations sont enregistrées sur l’appareil.</Text>
        </View>
      ) : null}

      {/* Temps liturgique */}
      <PressableScale onPress={() => router.push('/liturgy')} scaleTo={0.99} style={styles.liturgy} accessibilityLabel={`${season.label}${feast ? `, ${feast.name}` : ''}. Ouvrir le calendrier liturgique.`}>
        <View style={[styles.colorDot, { backgroundColor: COLOR_HEX[season.color] }]} />
        <Text variant="callout" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
          {season.label}
          {feast ? <Text variant="callout" tone="default">{`  ·  ${feast.name}`}</Text> : null}
        </Text>
      </PressableScale>

      <Animated.View entering={FadeInDown.duration(400)}>
        <DayCard done={plan.done} total={plan.total} celebrateKey={celebrateKey} />
      </Animated.View>

      {/* Habitudes */}
      <SectionHeader title="Mes habitudes" action="Gérer" onAction={() => router.push('/habits')} />
      {plan.items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Plus size={22} color={colors.primary} />}
            title="Une journée libre"
            message="Aucune habitude n’est prévue aujourd’hui. Prends tout de même quelques instants pour Dieu."
            action="Ajouter une habitude"
            onAction={() => router.push('/habit/new')}
          />
        </Card>
      ) : (
        <View style={{ gap: space.xs }}>
          {plan.items.map((it) => (
            <HabitRow
              key={`${it.habit.id}-${it.index}`}
              habit={it.habit}
              index={it.index}
              occurrences={it.occurrences}
              done={it.done}
              onToggle={() => onToggle(it.habit.id, it.index, it.done)}
              onLongPress={() => router.push({ pathname: '/habit/[id]', params: { id: it.habit.id } })}
            />
          ))}
        </View>
      )}

      {/* Défi en cours */}
      <SectionHeader title="Mon défi en cours" action={activeChallenges.length > 1 ? `Tous (${activeChallenges.length})` : 'Explorer'} onAction={() => router.push('/challenges')} />
      {mainChallenge ? (
        <ActiveChallengeCard
          uc={mainChallenge}
          completions={challengeCompletions}
          today={today}
          onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: mainChallenge.id } })}
          onContinue={() => router.push({ pathname: '/challenge/[id]', params: { id: mainChallenge.id } })}
        />
      ) : (
        <Card>
          <EmptyState title="Aucun défi en cours" message="Un défi t’aide à tenir une résolution sur quelques jours. Lequel te ferait du bien ?" action="Découvrir les défis" onAction={() => router.push('/challenges')} />
        </Card>
      )}

      {/* Bilan du dimanche */}
      {isSunday ? (
        <PressableScale onPress={() => router.push('/review')} scaleTo={0.99} style={[styles.review, { backgroundColor: colors.primarySoft }]} accessibilityLabel="Voir le bilan de la semaine">
          <View style={{ flex: 1 }}>
            <Text variant="overline" tone="primary">Dimanche</Text>
            <Text variant="subhead" style={{ marginTop: 4 }}>Ton bilan de la semaine est prêt</Text>
          </View>
          <Button label="Voir" size="sm" onPress={() => router.push('/review')} />
        </PressableScale>
      ) : null}

      {/* Parole du jour (lectures de la messe) */}
      <SectionHeader title="Parole du jour" action="Lectures" onAction={() => router.push('/readings')} />
      <PressableScale onPress={() => router.push('/readings')} scaleTo={0.99} accessibilityRole="button" accessibilityLabel="Lire les lectures du jour" testID="daily-word">
        <Card style={{ paddingVertical: space.xl }}>
          <Quote size={22} color={colors.accent} strokeWidth={1.5} />
          {daily.quote ? (
            <>
              <Text variant="headline" style={{ marginTop: space.sm, fontSize: 21, lineHeight: 29 }} testID="verse-text">« {daily.quote.text} »</Text>
              <Text variant="callout" tone="secondary" style={{ marginTop: space.md }}>{daily.quote.reference} · {daily.quote.readingLabel.toLowerCase()} du jour</Text>
            </>
          ) : daily.isLoading ? (
            <Text tone="secondary" style={{ marginTop: space.sm }}>Chargement de l’Évangile du jour…</Text>
          ) : (
            <>
              <Text variant="headline" style={{ marginTop: space.sm, fontSize: 21, lineHeight: 29 }} testID="verse-text">« {verse.text} »</Text>
              <Text variant="callout" tone="secondary" style={{ marginTop: space.md }}>{verse.reference}</Text>
              <Text variant="caption" tone="tertiary" style={{ marginTop: space.xs }}>Verset de la bibliothèque Habitus : les lectures du jour s’afficheront avec une connexion.</Text>
            </>
          )}
          <View style={[styles.readingsLink, { borderColor: colors.border }]}>
            <BookOpen size={17} color={colors.primary} strokeWidth={1.8} />
            <Text variant="callout" tone="primary" style={{ flex: 1 }}>Lire l’Évangile et les lectures</Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </View>
        </Card>
      </PressableScale>

      <Text variant="caption" tone="tertiary" center style={{ marginTop: space.xl }}>
        De petites habitudes. Une foi qui grandit chaque jour.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs, marginBottom: space.md },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  readingsLink: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 11, borderRadius: 18 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.md, marginBottom: space.sm },
  liturgy: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.md },
  colorDot: { width: 8, height: 8, borderRadius: 4 },
  review: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, marginTop: space.xl },
});
