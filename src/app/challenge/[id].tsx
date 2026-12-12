import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { confirmDialog as confirm } from '@/services/confirm';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, Pause, Pencil, Play, RotateCcw, Sparkles, Undo2, X } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, Card, Group, LinkRow, PressableScale, ProgressRing, Text, TextField } from '@/components/ui';
import { challengeProgress, DIFFICULTY_LABEL } from '@/domain/challenges';
import { formatDayMonth, formatFullDate } from '@/domain/dates';
import { liturgicalWindow } from '@/domain/liturgy';
import { challengeTemplateById } from '@/data/challenges';
import { IMAGES } from '@/data/images';
import { useToday } from '@/hooks/useToday';
import { haptics } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { toast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';


export default function ChallengeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isTemplate = id?.startsWith('template:');
  return isTemplate ? <TemplateDetail templateId={id!.slice(9)} /> : <UserChallengeDetail id={id!} />;
}

function Hero({ image, title, subtitle, overline }: { image: keyof typeof IMAGES; title: string; subtitle?: string; overline?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.hero, { paddingTop: insets.top }]}>
      <Image source={IMAGES[image]} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={['rgba(10,20,15,0.35)', 'rgba(10,20,15,0.05)', 'rgba(10,20,15,0.8)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.heroTop}>
        <PressableScale onPress={() => (router.canGoBack() ? router.back() : router.replace('/challenges'))} accessibilityLabel="Retour" style={styles.heroBtn}>
          <ChevronLeft size={22} color="#fff" />
        </PressableScale>
      </View>
      <View style={styles.heroText}>
        {overline ? <Text variant="overline" color="rgba(255,255,255,0.85)">{overline}</Text> : null}
        <Text variant="title" color="#fff" accessibilityRole="header" style={{ marginTop: 4 }}>{title}</Text>
        {subtitle ? <Text variant="callout" color="rgba(255,255,255,0.82)" style={{ marginTop: 4 }}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

function TemplateDetail({ templateId }: { templateId: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const t = challengeTemplateById(templateId);
  const { userChallenges, region, startChallenge } = useAppStore(useShallow((s) => ({ userChallenges: s.userChallenges, region: s.preferences.liturgicalRegion, startChallenge: s.startChallenge })));
  const [showAll, setShowAll] = useState(false);
  if (!t) return <NotFound />;
  const existing = userChallenges.find((u) => u.templateId === t.id && (u.status === 'active' || u.status === 'paused'));
  const w = t.liturgicalWindow ? liturgicalWindow(t.liturgicalWindow, today, region) : null;
  const duration = w?.isOpen ? Math.min(t.durationDays, w.remainingDays) : t.durationDays;
  const steps = showAll ? t.steps : t.steps.slice(0, 5);

  const start = () => {
    const uc = startChallenge(t.id);
    if (!uc) return toast('Ce défi n’est pas disponible aujourd’hui.', 'error');
    haptics.success();
    toast('Défi commencé. Bon chemin !', 'info');
    router.replace({ pathname: '/challenge/[id]', params: { id: uc.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView contentContainerStyle={{ paddingBottom: 140 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Hero image={t.image} title={t.title} subtitle={t.subtitle} overline={t.liturgicalWindow ? 'Temps liturgique' : undefined} />
        <View style={styles.body}>
          <View style={styles.metaRow}>
            <Meta label="Durée" value={`${duration} jours`} />
            <Meta label="Niveau" value={DIFFICULTY_LABEL[t.difficulty]} />
            <Meta label="XP" value={`${t.xpPerDay * duration + t.xpBonus} XP`} accent />
          </View>
          <Text style={{ marginTop: space.xl, fontSize: 16, lineHeight: 25 }}>{t.description}</Text>
          {w ? (
            <Card style={{ marginTop: space.lg, backgroundColor: colors.accentSoft, borderColor: 'transparent' }}>
              <Text variant="callout">
                {w.isOpen
                  ? `Proposé du ${formatDayMonth(w.start)} au ${formatFullDate(w.end)}. Il reste ${w.remainingDays} jour${w.remainingDays > 1 ? 's' : ''} : le parcours s’adapte au temps restant.`
                  : `Ce parcours ouvrira le ${formatFullDate(w.start)}, selon le calendrier liturgique.`}
              </Text>
            </Card>
          ) : null}

          <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.md }}>Déroulement</Text>
          <View style={{ gap: 0 }}>
            {steps.map((s, i) => (
              <View key={i} style={styles.timelineRow}>
                <View style={{ alignItems: 'center' }}>
                  <View style={[styles.timelineDot, { borderColor: colors.primary, backgroundColor: i === 0 ? colors.primary : colors.surface }]}>
                    <Text variant="caption" color={i === 0 ? colors.onPrimary : colors.primary} style={{ fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{i + 1}</Text>
                  </View>
                  {i < steps.length - 1 ? <View style={[styles.timelineLine, { backgroundColor: colors.border }]} /> : null}
                </View>
                <Text variant="body" style={{ flex: 1, paddingBottom: space.md, paddingTop: 2 }}>{s}</Text>
              </View>
            ))}
          </View>
          {t.steps.length > 5 ? (
            <PressableScale onPress={() => setShowAll((v) => !v)} accessibilityLabel={showAll ? 'Réduire' : 'Voir tout le déroulement'} style={{ paddingVertical: space.xs }}>
              <Text variant="callout" tone="primary">{showAll ? 'Réduire' : `Voir les ${t.steps.length} étapes`}</Text>
            </PressableScale>
          ) : null}
          <Text variant="caption" tone="tertiary" style={{ marginTop: space.lg }}>
            Un jour manqué ne fait rien perdre : l’étape suivante t’attend simplement le lendemain.
          </Text>
        </View>
      </Animated.ScrollView>
      <View style={[styles.cta, { paddingBottom: insets.bottom + space.md, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        {existing ? (
          <Button label="Voir mon défi en cours" size="lg" onPress={() => router.replace({ pathname: '/challenge/[id]', params: { id: existing.id } })} />
        ) : w && !w.isOpen ? (
          <Button label={`Disponible le ${formatDayMonth(w.start)}`} size="lg" disabled />
        ) : (
          <Button label="Commencer le défi" size="lg" onPress={start} testID="start-challenge" />
        )}
      </View>
    </View>
  );
}

function Meta({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.meta, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text variant="caption" tone="secondary">{label}</Text>
      <Text variant="subhead" tone={accent ? 'accent' : 'default'} style={{ marginTop: 2, fontSize: 15 }} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function UserChallengeDetail({ id }: { id: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const s = useAppStore(
    useShallow((st) => ({
      uc: st.userChallenges.find((u) => u.id === id),
      completions: st.challengeCompletions,
      habits: st.habits,
      validate: st.validateChallengeDay,
      undo: st.undoChallengeDay,
      setStatus: st.setChallengeStatus,
      restart: st.restartChallenge,
      update: st.updateChallenge,
    })),
  );
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(s.uc?.title ?? '');
  const [goal, setGoal] = useState(s.uc?.dailyGoal ?? '');
  const [target, setTarget] = useState(String(s.uc?.targetSteps ?? ''));
  const [err, setErr] = useState<string>();
  const p = useMemo(() => (s.uc ? challengeProgress(s.uc, s.completions, today) : null), [s.uc, s.completions, today]);
  if (!s.uc || !p) return <NotFound />;
  const uc = s.uc;
  const linked = s.habits.find((h) => h.id === uc.linkedHabitId);
  const stepText = uc.steps?.[Math.min(p.stepNumber - 1, (uc.steps?.length ?? 1) - 1)] ?? uc.dailyGoal;
  const total = p.target ?? Math.max(p.completed + 7, 14);

  const onValidate = () => {
    const res = s.validate(uc.id, today);
    if (!res.ok) { haptics.warning(); return toast(res.error, 'error'); }
    haptics.success();
    if (!res.finished) toast(`Étape validée · +${res.xp} XP`, 'xp');
  };

  const saveEdit = () => {
    const tt = title.trim();
    if (tt.length < 3 || tt.length > 80) return setErr('Le titre doit faire entre 3 et 80 caractères.');
    let targetSteps: number | null = uc.targetSteps;
    if (uc.targetSteps !== null) {
      const n = Number(target);
      if (!Number.isInteger(n) || n < Math.max(1, p.completed) || n > 365) return setErr(`Durée entre ${Math.max(1, p.completed)} et 365 étapes.`);
      targetSteps = n;
    }
    s.update(uc.id, { title: tt, dailyGoal: goal.trim() || undefined, targetSteps });
    setEditing(false);
    setErr(undefined);
    toast('Défi mis à jour. Ton historique est conservé.');
  };

  const statusLabel = uc.status === 'completed' ? 'Terminé' : uc.status === 'paused' ? 'En pause' : uc.status === 'abandoned' ? 'Arrêté' : p.target ? `Jour ${p.stepNumber} sur ${p.target}` : `Étape ${p.stepNumber}`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView contentContainerStyle={{ paddingBottom: 60 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Hero image={uc.image} title={uc.title} overline={statusLabel} />
        <View style={styles.body}>
          {/* Progression */}
          <Card style={styles.progressCard}>
            <ProgressRing value={p.target ? p.ratio : 0} size={96} stroke={8} color={colors.primary}>
              <Text variant="headline" style={{ fontSize: 24 }}>{p.target ? `${Math.round(p.ratio * 100)}%` : p.completed}</Text>
            </ProgressRing>
            <View style={{ flex: 1, gap: space.sm }}>
              <Stat label="Étapes validées" value={p.target ? `${p.completed} / ${p.target}` : String(p.completed)} />
              <Stat label="Restantes" value={p.remaining === null ? 'Sans fin fixée' : String(p.remaining)} />
              <Stat label="XP gagnés" value={String(p.xpEarned)} accent />
            </View>
          </Card>

          {/* Étape du jour */}
          {uc.status === 'active' || uc.status === 'paused' ? (
            <Card style={{ marginTop: space.md }}>
              <Text variant="overline" tone="secondary">Étape du jour</Text>
              {stepText ? <Text variant="headline" style={{ marginTop: 6 }}>{stepText}</Text> : null}
              {p.doneToday ? (
                <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.doneBadge, { backgroundColor: colors.primarySoft }]}>
                  <Check size={18} color={colors.primary} strokeWidth={2.4} />
                  <Text variant="bodyMedium" tone="primary" style={{ flex: 1 }}>Validée aujourd’hui. À demain !</Text>
                  <PressableScale onPress={() => s.undo(uc.id, today)} accessibilityLabel="Annuler la validation du jour" hitSlop={10}>
                    <Undo2 size={18} color={colors.textSecondary} />
                  </PressableScale>
                </Animated.View>
              ) : (
                <>
                  <Button
                    label={uc.status === 'paused' ? 'Défi en pause' : p.blockedReason === 'not_scheduled' ? `Prochaine étape le ${formatDayMonth(p.nextDay)}` : p.blockedReason === 'not_started' ? `Commence le ${formatDayMonth(uc.startDate)}` : 'Valider l’étape du jour'}
                    onPress={onValidate}
                    disabled={!p.canValidateToday}
                    size="lg"
                    style={{ marginTop: space.lg }}
                    icon={p.canValidateToday ? <Check size={18} color={colors.onPrimary} strokeWidth={2.4} /> : undefined}
                    testID="validate-step"
                  />
                  {p.canValidateToday ? <Text variant="caption" tone="tertiary" center style={{ marginTop: space.xs }}>+{uc.xpPerStep} XP{p.remaining === 1 && uc.xpBonus ? ` · bonus de fin ${uc.xpBonus} XP` : ''}</Text> : null}
                </>
              )}
              {p.estimatedEnd && p.remaining ? (
                <Text variant="caption" tone="secondary" style={{ marginTop: space.md }}>Fin estimée : {formatFullDate(p.estimatedEnd)}</Text>
              ) : null}
            </Card>
          ) : null}

          {/* Grille des jours */}
          <Text variant="headline" style={{ marginTop: space.xxl, marginBottom: space.md }}>Parcours</Text>
          <View style={styles.grid} accessibilityLabel={`${p.completed} étapes validées sur ${p.target ?? 'un parcours libre'}`}>
            {Array.from({ length: total }, (_, i) => {
              const done = i < p.completed;
              const current = i === p.completed && (uc.status === 'active') && !p.doneToday;
              return (
                <View key={i} style={[styles.cell, { backgroundColor: done ? colors.primary : colors.surface, borderColor: current ? colors.accent : done ? colors.primary : colors.border, borderWidth: current ? 2 : 1 }]}>
                  <Text variant="caption" color={done ? colors.onPrimary : current ? colors.text : colors.textTertiary} style={{ fontSize: 11, fontFamily: 'Inter_600SemiBold' }}>{i + 1}</Text>
                </View>
              );
            })}
          </View>
          <Text variant="caption" tone="tertiary" style={{ marginTop: space.sm }}>
            Commencé le {formatFullDate(uc.startDate)}{uc.attempt > 1 ? ` · tentative n°${uc.attempt}` : ''}. Un jour manqué ne fait rien perdre.
          </Text>

          {linked ? (
            <Card style={{ marginTop: space.lg }}>
              <Text variant="caption" tone="secondary">Habitude associée</Text>
              <Text variant="bodyMedium" style={{ marginTop: 2 }}>{linked.title}</Text>
            </Card>
          ) : null}

          {/* Modification */}
          {editing ? (
            <Card style={{ marginTop: space.lg }}>
              <TextField label="Titre" value={title} onChangeText={setTitle} maxLength={80} />
              <TextField label="Objectif quotidien" value={goal} onChangeText={setGoal} maxLength={140} placeholder="Ex. une dizaine de chapelet" />
              {uc.targetSteps !== null ? <TextField label="Nombre d’étapes" value={target} onChangeText={setTarget} keyboardType="number-pad" maxLength={3} /> : null}
              {err ? <Text variant="caption" tone="danger" style={{ marginTop: space.sm }}>{err}</Text> : null}
              <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
                <Button label="Annuler" variant="secondary" onPress={() => setEditing(false)} style={{ flex: 1 }} />
                <Button label="Enregistrer" onPress={saveEdit} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : null}

          <Text variant="overline" tone="secondary" style={{ marginTop: space.xxl, marginBottom: space.xs }}>Gérer</Text>
          <Group>
            {uc.status !== 'completed' && !editing ? <LinkRow label="Modifier l’objectif" icon={<Pencil size={18} color={colors.textSecondary} />} onPress={() => setEditing(true)} /> : null}
            {uc.status === 'active' ? <LinkRow label="Mettre en pause" icon={<Pause size={18} color={colors.textSecondary} />} onPress={() => { s.setStatus(uc.id, 'paused'); toast('Défi en pause. Reprends quand tu veux.'); }} /> : null}
            {uc.status === 'paused' || uc.status === 'abandoned' ? <LinkRow label="Reprendre" icon={<Play size={18} color={colors.textSecondary} />} onPress={() => s.setStatus(uc.id, 'active')} /> : null}
            <LinkRow
              label="Recommencer depuis le début"
              icon={<RotateCcw size={18} color={colors.textSecondary} />}
              onPress={() => confirm('Recommencer ce défi ?', 'Une nouvelle tentative commence aujourd’hui. Les XP déjà gagnés et ton historique sont conservés.', () => { s.restart(uc.id); toast('Nouvelle tentative commencée.'); }, 'Recommencer')}
            />
            {uc.status === 'active' || uc.status === 'paused' ? (
              <LinkRow label="Arrêter ce défi" tone="danger" icon={<X size={18} color={colors.danger} />} onPress={() => confirm('Arrêter ce défi ?', 'Tes étapes validées et tes XP restent acquis. Tu pourras le reprendre plus tard.', () => { s.setStatus(uc.id, 'abandoned'); router.back(); }, 'Arrêter')} />
            ) : null}
          </Group>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Text variant="callout" tone="secondary">{label}</Text>
      <Text variant="number" tone={accent ? 'accent' : 'default'}>{value}</Text>
    </View>
  );
}

function NotFound() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: space.xl, gap: space.md }}>
      <Sparkles size={28} color={colors.accent} />
      <Text variant="headline" center>Défi introuvable</Text>
      <Button label="Retour aux défis" variant="secondary" onPress={() => router.replace('/challenges')} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 320, justifyContent: 'space-between' },
  heroTop: { flexDirection: 'row', paddingHorizontal: space.lg, paddingTop: space.sm },
  heroBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  heroText: { padding: space.xl, width: '100%', maxWidth: 640, alignSelf: 'center' },
  body: { paddingHorizontal: space.lg, paddingTop: space.xl, width: '100%', maxWidth: 640, alignSelf: 'center' },
  metaRow: { flexDirection: 'row', gap: space.xs },
  meta: { flex: 1, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  timelineRow: { flexDirection: 'row', gap: space.md },
  timelineDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  timelineLine: { width: 1.5, flex: 1, minHeight: 12 },
  cta: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
  progressCard: { flexDirection: 'row', alignItems: 'center', gap: space.xl, marginTop: -space.xxxl },
  doneBadge: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, marginTop: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
