import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft } from 'lucide-react-native';
import { Button, Icon, PressableScale, Text, TextField } from '@/components/ui';
import type { Intention } from '@/domain/types';
import { CHALLENGE_TEMPLATES } from '@/data/challenges';
import { DEFAULT_HABIT_IDS, HABIT_TEMPLATES } from '@/data/habitTemplates';
import { IMAGES } from '@/data/images';
import { haptics } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { isSupabaseConfigured } from '@/sync/supabase';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CATEGORY_LABEL } from '@/domain/stats';

const INTENTIONS: { id: Intention; label: string; icon: Parameters<typeof Icon>[0]['name']; habits: string[]; challenge: string }[] = [
  { id: 'pray_regularly', label: 'Prier plus régulièrement', icon: 'sunrise', habits: ['morning_prayer', 'evening_prayer'], challenge: 'morning-7' },
  { id: 'read_bible', label: 'Lire davantage la Bible', icon: 'book-open', habits: ['bible_reading'], challenge: 'gospel-7' },
  { id: 'discover_rosary', label: 'Découvrir le chapelet', icon: 'circle-dot', habits: ['rosary'], challenge: 'rosary-30' },
  { id: 'relationship_god', label: 'Développer ma relation avec Dieu', icon: 'heart', habits: ['think_of_god', 'silence'], challenge: 'silence-14' },
  { id: 'charity', label: 'Être plus charitable', icon: 'hand-heart', habits: ['charity_act'], challenge: 'charity-7' },
  { id: 'sacraments', label: 'Mieux vivre les sacrements', icon: 'church', habits: ['mass_sunday', 'examen'], challenge: 'evening-7' },
];

const STEPS = 5;

export default function Onboarding() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const startDemo = useAppStore((s) => s.startDemo);
  const [step, setStep] = useState(0);
  const [intentions, setIntentions] = useState<Intention[]>([]);
  const [habitIds, setHabitIds] = useState<string[] | null>(null);
  const [challengeId, setChallengeId] = useState<string | null | undefined>(undefined);
  const [firstName, setFirstName] = useState('');
  const [nameError, setNameError] = useState<string>();

  // Habitudes suggérées selon les intentions (modifiables)
  const suggestedHabits = useMemo(() => {
    const set = new Set<string>(intentions.length ? [] : DEFAULT_HABIT_IDS);
    for (const i of intentions) INTENTIONS.find((x) => x.id === i)?.habits.forEach((h) => set.add(h));
    if (set.size < 3) DEFAULT_HABIT_IDS.forEach((h) => set.size < 4 && set.add(h));
    return [...set];
  }, [intentions]);
  const selectedHabits = habitIds ?? suggestedHabits;

  const suggestedChallenges = useMemo(() => {
    const ids = new Set<string>();
    for (const i of intentions) {
      const c = INTENTIONS.find((x) => x.id === i)?.challenge;
      if (c) ids.add(c);
    }
    for (const d of ['morning-7', 'gospel-7', 'rosary-30']) if (ids.size < 3) ids.add(d);
    return [...ids].slice(0, 4).map((id) => CHALLENGE_TEMPLATES.find((c) => c.id === id)!).filter(Boolean);
  }, [intentions]);
  const selectedChallenge = challengeId === undefined ? suggestedChallenges[0]?.id ?? null : challengeId;

  const next = () => { haptics.light(); setStep((s) => Math.min(STEPS - 1, s + 1)); };
  const back = () => setStep((s) => Math.max(0, s - 1));

  const finish = () => {
    const name = firstName.trim();
    if (name.length > 40) return setNameError('40 caractères maximum.');
    if (name && !/^[\p{L}\p{M}' -]+$/u.test(name)) return setNameError('Utilise uniquement des lettres.');
    haptics.success();
    completeOnboarding({ firstName: name, intentions, habitTemplateIds: selectedHabits, challengeTemplateId: selectedChallenge ?? undefined });
    router.replace('/');
  };

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  if (step === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F1D17' }}>
        <Image source={IMAGES['sunrise-field']} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradient colors={['rgba(15,29,23,0.05)', 'rgba(15,29,23,0.55)', 'rgba(15,29,23,0.96)']} locations={[0, 0.45, 0.8]} style={StyleSheet.absoluteFill} />
        <View style={[styles.welcome, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl }]}>
          <Animated.View entering={FadeIn.duration(700)}>
            <Text variant="overline" color="#C4A66A" style={{ letterSpacing: 4 }}>HABITUS</Text>
          </Animated.View>
          <View style={{ flex: 1 }} />
          <Animated.View entering={FadeIn.delay(200).duration(700)} style={{ gap: space.md }}>
            <Text variant="hero" color="#F7F5EF" style={{ fontSize: 38, lineHeight: 44 }} accessibilityRole="header">
              Ta foi mérite une place dans ton quotidien.
            </Text>
            <Text color="rgba(247,245,239,0.78)" style={{ fontSize: 16, lineHeight: 24 }}>
              De petites habitudes, des défis à ta mesure, une progression visible. Sans pression, sans culpabilité.
            </Text>
          </Animated.View>
          <Animated.View entering={FadeIn.delay(450).duration(700)} style={{ gap: space.sm, marginTop: space.xxl }}>
            <Button label="Commencer" size="lg" variant="light" onPress={next} testID="onboarding-start" />
            <PressableScale onPress={() => { startDemo(); router.replace('/'); }} style={styles.ghostLight} accessibilityLabel="Découvrir avec des données de démonstration" testID="onboarding-demo">
              <Text variant="subhead" color="#F7F5EF">Découvrir avec la démo</Text>
            </PressableScale>
            {isSupabaseConfigured ? (
              <PressableScale onPress={() => router.push('/auth')} style={{ alignItems: 'center', paddingVertical: 8 }} accessibilityLabel="J’ai déjà un compte">
                <Text variant="callout" color="rgba(247,245,239,0.7)">J’ai déjà un compte</Text>
              </PressableScale>
            ) : null}
          </Animated.View>
        </View>
      </View>
    );
  }

  const titles = ['', 'Qu’aimerais-tu développer ?', 'Construisons ta routine.', 'Fixe-toi un premier objectif.', 'Ton chemin commence aujourd’hui.'];
  const subtitles = [
    '',
    'Choisis une ou plusieurs intentions. Tu pourras les changer plus tard.',
    'Quelques habitudes suffisent pour commencer. Mieux vaut peu, mais tenu.',
    'Un défi court pour démarrer avec élan. Tu peux aussi passer cette étape.',
    'Comment souhaites-tu qu’on t’appelle ?',
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <PressableScale onPress={back} accessibilityLabel="Étape précédente" hitSlop={12} style={[styles.backBtn, { borderColor: colors.border }]}>
          <ChevronLeft size={20} color={colors.text} />
        </PressableScale>
        <View style={styles.dots} accessibilityLabel={`Étape ${step + 1} sur ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i <= step ? colors.primary : colors.border, width: i === step ? 22 : 8 }]} />
          ))}
        </View>
        {step < 4 ? (
          <PressableScale onPress={next} hitSlop={12} accessibilityLabel="Passer cette étape" testID="onboarding-skip">
            <Text variant="callout" tone="secondary">Passer</Text>
          </PressableScale>
        ) : <View style={{ width: 44 }} />}
      </View>

      <Animated.View key={step} entering={FadeInRight.duration(260)} exiting={FadeOutLeft.duration(160)} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text variant="title" accessibilityRole="header">{titles[step]}</Text>
          <Text tone="secondary" style={{ marginTop: space.xs, marginBottom: space.xl }}>{subtitles[step]}</Text>

          {step === 1 && (
            <View style={{ gap: space.xs }}>
              {INTENTIONS.map((it) => {
                const sel = intentions.includes(it.id);
                return (
                  <SelectRow key={it.id} selected={sel} label={it.label} icon={it.icon} onPress={() => { haptics.selection(); setIntentions(toggle(intentions, it.id)); setHabitIds(null); setChallengeId(undefined); }} />
                );
              })}
            </View>
          )}

          {step === 2 && (
            <View style={{ gap: space.lg }}>
              {(['prayer', 'bible', 'sacraments', 'charity', 'spirituality', 'discipline', 'community'] as const).map((cat) => {
                const items = HABIT_TEMPLATES.filter((h) => h.category === cat);
                if (!items.length) return null;
                return (
                  <View key={cat} style={{ gap: space.xs }}>
                    <Text variant="overline" tone="secondary">{CATEGORY_LABEL[cat]}</Text>
                    {items.map((h) => (
                      <SelectRow
                        key={h.id}
                        selected={selectedHabits.includes(h.id)}
                        label={h.title}
                        hint={`${h.xp} XP`}
                        icon={h.icon}
                        onPress={() => { haptics.selection(); setHabitIds(toggle(selectedHabits, h.id)); }}
                      />
                    ))}
                  </View>
                );
              })}
            </View>
          )}

          {step === 3 && (
            <View style={{ gap: space.sm }}>
              {suggestedChallenges.map((c) => {
                const sel = selectedChallenge === c.id;
                return (
                  <PressableScale key={c.id} onPress={() => { haptics.selection(); setChallengeId(c.id); }} accessibilityRole="radio" accessibilityState={{ selected: sel }} accessibilityLabel={c.title} style={[styles.goalCard, { borderColor: sel ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
                    <Image source={IMAGES[c.image]} style={styles.goalImg} contentFit="cover" />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text variant="subhead">{c.title}</Text>
                      <Text variant="caption" tone="secondary" numberOfLines={2}>{c.subtitle}</Text>
                    </View>
                    <View style={[styles.radio, { borderColor: sel ? colors.primary : colors.borderStrong, backgroundColor: sel ? colors.primary : 'transparent' }]}>
                      {sel ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
                    </View>
                  </PressableScale>
                );
              })}
              <PressableScale onPress={() => setChallengeId(null)} accessibilityRole="radio" accessibilityState={{ selected: selectedChallenge === null }} style={[styles.later, { borderColor: selectedChallenge === null ? colors.primary : colors.border }]}>
                <Text variant="callout" tone={selectedChallenge === null ? 'primary' : 'secondary'}>Je choisirai plus tard</Text>
              </PressableScale>
            </View>
          )}

          {step === 4 && (
            <View>
              <TextField
                placeholder="Ton prénom"
                value={firstName}
                onChangeText={(t) => { setFirstName(t); setNameError(undefined); }}
                autoCapitalize="words"
                autoComplete="given-name"
                textContentType="givenName"
                returnKeyType="done"
                onSubmitEditing={finish}
                maxLength={40}
                error={nameError}
                testID="onboarding-name"
                accessibilityLabel="Prénom"
              />
              <View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text variant="overline" tone="secondary">Ta routine</Text>
                <Text variant="bodyMedium" style={{ marginTop: 6 }}>
                  {selectedHabits.length} habitude{selectedHabits.length > 1 ? 's' : ''} quotidienne{selectedHabits.length > 1 ? 's' : ''}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={3}>
                  {selectedHabits.map((id) => HABIT_TEMPLATES.find((h) => h.id === id)?.title).filter(Boolean).join(' · ') || 'Aucune pour l’instant — tu pourras en ajouter.'}
                </Text>
                {selectedChallenge ? (
                  <>
                    <Text variant="overline" tone="secondary" style={{ marginTop: space.md }}>Premier objectif</Text>
                    <Text variant="bodyMedium" style={{ marginTop: 6 }}>{CHALLENGE_TEMPLATES.find((c) => c.id === selectedChallenge)?.title}</Text>
                  </>
                ) : null}
              </View>
              <Text variant="caption" tone="tertiary" style={{ marginTop: space.lg }}>
                Les XP récompensent ta régularité. Ils ne mesurent ni ta valeur, ni ta proximité avec Dieu.
              </Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.md, borderTopColor: colors.border, backgroundColor: colors.background }]}>
        {step < 4 ? (
          <Button label="Continuer" size="lg" onPress={next} disabled={step === 2 && selectedHabits.length === 0} testID="onboarding-next" />
        ) : (
          <Button label="Commencer mon chemin" size="lg" onPress={finish} testID="onboarding-finish" />
        )}
      </View>
    </View>
  );
}

function SelectRow({ selected, label, hint, icon, onPress }: { selected: boolean; label: string; hint?: string; icon: Parameters<typeof Icon>[0]['name']; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} scaleTo={0.985} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={label} style={[styles.select, { backgroundColor: selected ? colors.primarySoft : colors.surface, borderColor: selected ? colors.primary : colors.border }]}>
      <Icon name={icon} size={20} color={selected ? colors.primary : colors.textSecondary} />
      <Text variant="bodyMedium" style={{ flex: 1 }}>{label}</Text>
      {hint ? <Text variant="caption" tone="tertiary">{hint}</Text> : null}
      <View style={[styles.radio, { borderRadius: 7, borderColor: selected ? colors.primary : colors.borderStrong, backgroundColor: selected ? colors.primary : 'transparent' }]}>
        {selected ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  welcome: { flex: 1, paddingHorizontal: space.xl, width: '100%', maxWidth: 560, alignSelf: 'center' },
  ghostLight: { height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(247,245,239,0.35)' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: space.sm, width: '100%', maxWidth: 640, alignSelf: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 8, borderRadius: 4 },
  content: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xxl, width: '100%', maxWidth: 640, alignSelf: 'center' },
  select: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, minHeight: 56, borderRadius: radius.md, borderWidth: 1 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  goalCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, paddingRight: space.md, borderRadius: radius.lg, borderWidth: 1.5 },
  goalImg: { width: 64, height: 64, borderRadius: 12 },
  later: { alignItems: 'center', justifyContent: 'center', height: 50, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed' },
  summary: { marginTop: space.xl, padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  footer: { paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
