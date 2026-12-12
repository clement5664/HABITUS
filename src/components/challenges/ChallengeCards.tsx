import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, Pause, Sparkles } from 'lucide-react-native';
import { challengeProgress, DIFFICULTY_LABEL } from '@/domain/challenges';
import { formatDayMonth } from '@/domain/dates';
import type { ChallengeCompletion, ChallengeTemplate, DateKey, UserChallenge } from '@/domain/types';
import { IMAGES } from '@/data/images';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '../ui/Button';
import { PressableScale } from '../ui/PressableScale';
import { ProgressBar } from '../ui/ProgressBar';
import { Text } from '../ui/Text';

export function ActiveChallengeCard({ uc, completions, today, onPress, onContinue, compact }: { uc: UserChallenge; completions: ChallengeCompletion[]; today: DateKey; onPress: () => void; onContinue?: () => void; compact?: boolean }) {
  const { colors } = useTheme();
  const p = challengeProgress(uc, completions, today);
  const remainingLabel = p.remaining === null ? 'Sans durée fixe' : p.remaining === 0 ? 'Terminé' : `${p.remaining} jour${p.remaining > 1 ? 's' : ''} restant${p.remaining > 1 ? 's' : ''}`;
  return (
    <PressableScale onPress={onPress} scaleTo={0.985} accessibilityLabel={`${uc.title}, ${p.completed} étapes validées, ${remainingLabel}`} style={[styles.activeCard, { backgroundColor: colors.surface, borderColor: colors.border }]} testID={`active-challenge-${uc.title}`}>
      <View style={[styles.activeImage, compact && { height: 110 }]}>
        <Image source={IMAGES[uc.image]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
        <LinearGradient colors={['rgba(10,20,15,0)', 'rgba(10,20,15,0.65)']} style={StyleSheet.absoluteFill} />
        <View style={styles.imageText}>
          {uc.status === 'paused' ? (
            <View style={styles.pill}><Pause size={12} color="#fff" /><Text variant="caption" color="#fff">En pause</Text></View>
          ) : (
            <Text variant="overline" color="rgba(255,255,255,0.85)">
              {p.target ? `Jour ${p.stepNumber} sur ${p.target}` : `Étape ${p.stepNumber}`}
            </Text>
          )}
          <Text variant="headline" color="#fff" numberOfLines={2} style={{ marginTop: 4 }}>{uc.title}</Text>
        </View>
      </View>
      <View style={{ padding: space.lg, gap: space.sm }}>
        {p.target ? <ProgressBar value={p.ratio} label={`Progression du défi ${uc.title}`} /> : null}
        <View style={styles.rowBetween}>
          <Text variant="callout" tone="secondary">{p.target ? `${p.completed}/${p.target} · ${remainingLabel}` : `${p.completed} étape${p.completed > 1 ? 's' : ''} validée${p.completed > 1 ? 's' : ''}`}</Text>
          <Text variant="callout" tone="accent">{p.xpEarned} XP</Text>
        </View>
        {onContinue ? (
          <Button
            label={p.doneToday ? 'Étape du jour validée' : p.blockedReason === 'not_scheduled' ? `Prochaine étape le ${formatDayMonth(p.nextDay)}` : 'Continuer'}
            variant={p.doneToday || p.blockedReason ? 'secondary' : 'primary'}
            onPress={onContinue}
            style={{ marginTop: space.xs }}
            testID="challenge-continue"
          />
        ) : null}
      </View>
    </PressableScale>
  );
}

export function TemplateCard({ t, onPress, availability, width }: { t: ChallengeTemplate; onPress: () => void; availability?: { open: boolean; label: string }; width?: number }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} scaleTo={0.98} style={[styles.templateCard, { backgroundColor: colors.surface, borderColor: colors.border }, width ? { width } : null]} accessibilityLabel={`${t.title}, ${t.durationDays} jours, ${DIFFICULTY_LABEL[t.difficulty]}`} testID={`template-${t.id}`}>
      <View style={styles.templateImage}>
        <Image source={IMAGES[t.image]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        <LinearGradient colors={['rgba(10,20,15,0)', 'rgba(10,20,15,0.35)']} style={StyleSheet.absoluteFill} />
        <View style={[styles.durationPill, { backgroundColor: 'rgba(255,254,250,0.92)' }]}>
          <Text variant="caption" style={{ fontFamily: 'Inter_600SemiBold' }} color="#202720">{t.durationDays} j</Text>
        </View>
      </View>
      <View style={{ padding: space.md, gap: 4, flex: 1 }}>
        <Text variant="subhead" numberOfLines={2}>{t.title}</Text>
        <Text variant="caption" tone="secondary" numberOfLines={2}>{t.subtitle}</Text>
        <View style={[styles.rowBetween, { marginTop: 'auto', paddingTop: space.xs }]}>
          <Text variant="caption" tone="tertiary">{DIFFICULTY_LABEL[t.difficulty]}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Sparkles size={12} color={colors.accent} />
            <Text variant="caption" tone="accent">{t.xpPerDay * t.durationDays + t.xpBonus} XP</Text>
          </View>
        </View>
        {availability ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Calendar size={12} color={availability.open ? colors.primary : colors.textTertiary} />
            <Text variant="caption" color={availability.open ? colors.primary : colors.textTertiary} numberOfLines={1}>{availability.label}</Text>
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  activeCard: { borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden' },
  activeImage: { height: 150, justifyContent: 'flex-end' },
  imageText: { padding: space.lg },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  templateCard: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  templateImage: { height: 112 },
  durationPill: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
});
