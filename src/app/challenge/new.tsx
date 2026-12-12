import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Chip, FieldLabel, PressableScale, Screen, StackHeader, Text, TextField } from '@/components/ui';
import { Stepper, WeekdayPicker } from '@/components/forms/Pickers';
import { addDays, todayKey } from '@/domain/dates';
import { stepsForDuration } from '@/domain/schedule';
import type { ChallengeSchedule, ImageKey, Weekday } from '@/domain/types';
import { challengeFormSchema, type ChallengeFormValues } from '@/domain/validation';
import { IMAGE_KEYS, IMAGES } from '@/data/images';
import { haptics } from '@/services/haptics';
import { requestPermission } from '@/services/notifications';
import { useAppStore } from '@/store/useAppStore';
import { toast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const EXAMPLES: { title: string; values: Partial<ChallengeFormValues> }[] = [
  { title: 'Un chapelet par jour, 30 jours', values: { title: 'Un chapelet chaque jour pendant 30 jours', durationMode: 'days', durationValue: 30, scheduleKind: 'daily', dailyGoal: 'Prier un chapelet', image: 'mist-forest', xpPerStep: 15 } },
  { title: '10 min de Bible le matin, 21 jours', values: { title: 'Lire 10 minutes de Bible tous les matins', durationMode: 'days', durationValue: 21, scheduleKind: 'daily', dailyGoal: '10 minutes de lecture', reminderTime: '07:30', image: 'bible-coffee', xpPerStep: 10 } },
  { title: 'La messe chaque dimanche, 3 mois', values: { title: 'Aller à la messe chaque dimanche', durationMode: 'months', durationValue: 3, scheduleKind: 'weekdays', days: [0], dailyGoal: 'Participer à la messe', image: 'forest-light', xpPerStep: 25 } },
  { title: '15 min d’adoration par semaine, 2 mois', values: { title: '15 minutes d’adoration chaque semaine', durationMode: 'months', durationValue: 2, scheduleKind: 'weekdays', days: [4], dailyGoal: '15 minutes devant le Saint-Sacrement', image: 'pier', xpPerStep: 20 } },
];

export default function NewChallenge() {
  const { colors } = useTheme();
  const allHabits = useAppStore((s) => s.habits);
  const habits = React.useMemo(() => allHabits.filter((h) => !h.archivedOn), [allHabits]);
  const create = useAppStore((s) => s.createCustomChallenge);
  const { control, handleSubmit, watch, reset, getValues, formState: { errors } } = useForm<ChallengeFormValues>({
    resolver: zodResolver(challengeFormSchema),
    mode: 'onBlur',
    defaultValues: { title: '', description: '', linkedHabitId: '', durationMode: 'days', durationValue: 21, scheduleKind: 'daily', days: [0], dailyGoal: '', startDate: todayKey(), reminderTime: '', xpPerStep: 10, image: 'bridge-path' },
  });
  const v = watch();
  const durationDays = v.durationMode === 'weeks' ? v.durationValue * 7 : v.durationMode === 'months' ? v.durationValue * 30 : v.durationValue;
  const schedule: ChallengeSchedule = v.scheduleKind === 'daily' ? { kind: 'daily' } : { kind: 'weekdays', days: v.days as Weekday[] };
  const steps = v.durationMode === 'open' ? null : v.scheduleKind === 'weekdays' && v.days.length === 0 ? 0 : stepsForDuration(schedule, v.startDate.length === 10 ? v.startDate : todayKey(), durationDays);

  const onSubmit = async (f: ChallengeFormValues) => {
    if (f.reminderTime) await requestPermission().catch(() => false);
    const sched: ChallengeSchedule = f.scheduleKind === 'daily' ? { kind: 'daily' } : { kind: 'weekdays', days: [...f.days].sort() as Weekday[] };
    const days = f.durationMode === 'weeks' ? f.durationValue * 7 : f.durationMode === 'months' ? f.durationValue * 30 : f.durationValue;
    const linked = habits.find((h) => h.id === f.linkedHabitId);
    const uc = create({
      title: f.title, description: f.description, linkedHabitId: linked?.id, durationDays: f.durationMode === 'open' ? null : days,
      schedule: sched, dailyGoal: f.dailyGoal, startDate: f.startDate, reminderTime: f.reminderTime || undefined, xpPerStep: f.xpPerStep,
      image: f.image as ImageKey, icon: linked?.icon ?? 'compass',
    });
    haptics.success();
    toast('Ton défi est prêt. Bon chemin !');
    router.replace({ pathname: '/challenge/[id]', params: { id: uc.id } });
  };

  return (
    <Screen header={<StackHeader title="Nouveau défi" modal />}>
      <Text variant="title" style={{ marginTop: space.sm }}>Crée ton défi</Text>
      <Text tone="secondary" style={{ marginTop: 4 }}>Une résolution claire, une durée réaliste. Tu pourras l’ajuster sans perdre ton historique.</Text>

      <FieldLabel>Inspirations</FieldLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.xs, paddingHorizontal: space.lg }}>
        {EXAMPLES.map((e) => <Chip key={e.title} label={e.title} onPress={() => reset({ ...getValues(), ...e.values })} />)}
      </ScrollView>

      <Controller control={control} name="title" render={({ field }) => (
        <TextField label="Nom du défi" placeholder="Ex. Prier le chapelet chaque jour" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.title?.message} maxLength={80} testID="challenge-title" />
      )} />
      <Controller control={control} name="description" render={({ field }) => (
        <TextField label="Description" hint="Facultatif — pourquoi ce défi compte pour toi" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.description?.message} maxLength={280} multiline />
      )} />
      <Controller control={control} name="dailyGoal" render={({ field }) => (
        <TextField label="Objectif de chaque étape" placeholder="Ex. une dizaine de chapelet" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.dailyGoal?.message} maxLength={140} />
      )} />

      {habits.length ? (
        <>
          <FieldLabel hint="Facultatif">Habitude associée</FieldLabel>
          <Controller control={control} name="linkedHabitId" render={({ field }) => (
            <View style={styles.wrap}>
              <Chip label="Aucune" selected={!field.value} onPress={() => field.onChange('')} />
              {habits.map((h) => <Chip key={h.id} label={h.title} selected={field.value === h.id} onPress={() => field.onChange(h.id)} />)}
            </View>
          )} />
        </>
      ) : null}

      <FieldLabel>Durée</FieldLabel>
      <Controller control={control} name="durationMode" render={({ field }) => (
        <View style={styles.wrap}>
          {([['days', 'En jours'], ['weeks', 'En semaines'], ['months', 'En mois'], ['open', 'Sans durée fixe']] as const).map(([k, l]) => (
            <Chip key={k} label={l} selected={field.value === k} onPress={() => field.onChange(k)} />
          ))}
        </View>
      )} />
      {v.durationMode !== 'open' ? (
        <View style={{ marginTop: space.sm }}>
          <Controller control={control} name="durationValue" render={({ field }) => (
            <Stepper label="Durée" value={field.value} onChange={field.onChange} min={1} max={v.durationMode === 'days' ? 365 : v.durationMode === 'weeks' ? 52 : 12} suffix={v.durationMode === 'days' ? 'jours' : v.durationMode === 'weeks' ? 'sem.' : 'mois'} />
          )} />
          {errors.durationValue ? <Text variant="caption" tone="danger" style={{ marginTop: 6 }}>{errors.durationValue.message}</Text> : null}
        </View>
      ) : null}

      <FieldLabel>Fréquence</FieldLabel>
      <Controller control={control} name="scheduleKind" render={({ field }) => (
        <View style={styles.wrap}>
          <Chip label="Chaque jour" selected={field.value === 'daily'} onPress={() => field.onChange('daily')} />
          <Chip label="Certains jours" selected={field.value === 'weekdays'} onPress={() => field.onChange('weekdays')} />
        </View>
      )} />
      {v.scheduleKind === 'weekdays' ? (
        <View style={{ marginTop: space.sm }}>
          <Controller control={control} name="days" render={({ field }) => <WeekdayPicker value={field.value} onChange={field.onChange} />} />
          {errors.days ? <Text variant="caption" tone="danger" style={{ marginTop: 6 }}>{errors.days.message}</Text> : null}
        </View>
      ) : null}

      <FieldLabel>Date de début</FieldLabel>
      <Controller control={control} name="startDate" render={({ field }) => (
        <View>
          <View style={styles.wrap}>
            <Chip label="Aujourd’hui" selected={field.value === todayKey()} onPress={() => field.onChange(todayKey())} />
            <Chip label="Demain" selected={field.value === addDays(todayKey(), 1)} onPress={() => field.onChange(addDays(todayKey(), 1))} />
          </View>
          <TextField value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} placeholder="AAAA-MM-JJ" maxLength={10} error={errors.startDate?.message} style={{ marginTop: space.sm }} accessibilityLabel="Date de début" />
        </View>
      )} />

      <Controller control={control} name="reminderTime" render={({ field }) => (
        <TextField
          label="Heure de rappel"
          hint="Facultatif — HH:MM"
          placeholder="Ex. 20:30"
          value={field.value}
          onChangeText={(t) => field.onChange(t.replace(/[^\d:]/g, '').replace(/^(\d{2})(\d)/, '$1:$2').slice(0, 5))}
          onBlur={field.onBlur}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          error={errors.reminderTime?.message}
        />
      )} />

      <FieldLabel>XP par étape</FieldLabel>
      <Controller control={control} name="xpPerStep" render={({ field }) => <Stepper label="XP par étape" value={field.value} onChange={field.onChange} min={1} max={50} step={5} suffix="XP" />} />

      <FieldLabel>Illustration</FieldLabel>
      <Controller control={control} name="image" render={({ field }) => (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.xs, paddingHorizontal: space.lg }}>
          {IMAGE_KEYS.map((k) => (
            <PressableScale key={k} onPress={() => field.onChange(k)} accessibilityRole="radio" accessibilityState={{ selected: field.value === k }} accessibilityLabel={`Illustration ${k}`} style={[styles.thumb, { borderColor: field.value === k ? colors.primary : 'transparent' }]}>
              <Image source={IMAGES[k]} style={{ width: '100%', height: '100%', borderRadius: 10 }} contentFit="cover" />
            </PressableScale>
          ))}
        </ScrollView>
      )} />

      <View style={[styles.summary, { backgroundColor: colors.primarySoft }]}>
        <Text variant="callout">
          {steps === null
            ? 'Défi sans durée fixe : chaque étape validée compte, sans date de fin.'
            : `${steps} étape${(steps ?? 0) > 1 ? 's' : ''} à valider · ${(steps ?? 0) * v.xpPerStep} XP + un bonus de fin.`}
        </Text>
      </View>

      <Button label="Créer le défi" size="lg" onPress={handleSubmit(onSubmit, () => haptics.warning())} style={{ marginTop: space.xl }} testID="challenge-save" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  thumb: { width: 76, height: 76, borderRadius: 13, borderWidth: 2, padding: 2 },
  summary: { padding: space.lg, borderRadius: radius.md, marginTop: space.xl },
});
