import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react-native';
import { Button, Chip, FieldLabel, Group, Icon, Screen, StackHeader, SwitchRow, Text, TextField } from '@/components/ui';
import { IconPicker, Stepper, WeekdayPicker } from '@/components/forms/Pickers';
import { addDays, todayKey } from '@/domain/dates';
import { CATEGORY_LABEL } from '@/domain/stats';
import type { Habit, HabitCategory, HabitFrequency, IconName, Weekday } from '@/domain/types';
import { habitFormSchema, type HabitFormValues } from '@/domain/validation';
import { HABIT_TEMPLATES, type HabitTemplate } from '@/data/habitTemplates';
import { haptics } from '@/services/haptics';
import { confirmDialog } from '@/services/confirm';
import { requestPermission } from '@/services/notifications';
import { useAppStore } from '@/store/useAppStore';
import { toast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const CATEGORIES = Object.keys(CATEGORY_LABEL) as HabitCategory[];

function toForm(h?: Habit): HabitFormValues {
  const f = h?.frequency ?? { kind: 'daily' };
  return {
    title: h?.title ?? '',
    description: h?.description ?? '',
    category: h?.category ?? 'prayer',
    icon: h?.icon ?? 'sparkles',
    frequencyKind: f.kind,
    days: f.kind === 'weekdays' ? f.days : [1, 2, 3, 4, 5],
    timesPerWeek: f.kind === 'times_per_week' ? f.times : 3,
    weeklyDay: f.kind === 'weekly' ? f.day : 0,
    interval: f.kind === 'every_n_days' ? f.interval : 2,
    timesPerDay: h?.timesPerDay ?? 1,
    reminderEnabled: h?.reminderEnabled ?? false,
    reminderTime: h?.reminderTime ?? '',
    xpReward: h?.xpReward ?? 10,
    startDate: h?.startDate ?? todayKey(),
    goal: h?.goal ?? '',
  };
}

function toFrequency(v: HabitFormValues): HabitFrequency {
  switch (v.frequencyKind) {
    case 'daily': return { kind: 'daily' };
    case 'weekdays': return { kind: 'weekdays', days: [...v.days].sort() as Weekday[] };
    case 'times_per_week': return { kind: 'times_per_week', times: v.timesPerWeek };
    case 'weekly': return { kind: 'weekly', day: v.weeklyDay as Weekday };
    case 'every_n_days': return { kind: 'every_n_days', interval: v.interval };
  }
}

export default function HabitEditor() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const habit = useAppStore((s) => s.habits.find((h) => h.id === id));
  const upsertHabit = useAppStore((s) => s.upsertHabit);
  const archiveHabit = useAppStore((s) => s.archiveHabit);
  const defaults = useMemo(() => toForm(habit), [habit]);
  const { control, handleSubmit, watch, reset, setValue, formState: { errors, isSubmitting } } = useForm<HabitFormValues>({ resolver: zodResolver(habitFormSchema), defaultValues: defaults, mode: 'onBlur' });
  const kind = watch('frequencyKind');
  const reminderEnabled = watch('reminderEnabled');
  const icon = watch('icon');

  if (!isNew && !habit) {
    return (
      <Screen header={<StackHeader title="Habitude" modal />}>
        <Text tone="secondary" center style={{ marginTop: space.xxl }}>Cette habitude n’existe plus.</Text>
      </Screen>
    );
  }

  const applyTemplate = (t: HabitTemplate) => {
    haptics.selection();
    reset({
      ...toForm(),
      title: t.title,
      description: t.description ?? '',
      category: t.category,
      icon: t.icon,
      xpReward: t.xp,
      reminderEnabled: !!t.reminderTime,
      reminderTime: t.reminderTime ?? '',
      frequencyKind: t.frequency?.kind ?? 'daily',
      ...(t.frequency?.kind === 'weekly' ? { weeklyDay: t.frequency.day } : {}),
      ...(t.frequency?.kind === 'times_per_week' ? { timesPerWeek: t.frequency.times } : {}),
      ...(t.frequency?.kind === 'every_n_days' ? { interval: t.frequency.interval } : {}),
    });
  };

  const onSubmit = async (v: HabitFormValues) => {
    if (v.reminderEnabled) await requestPermission().catch(() => false);
    const tpl = HABIT_TEMPLATES.find((t) => t.title === v.title);
    upsertHabit({
      id: habit?.id,
      title: v.title.trim(),
      description: v.description.trim() || undefined,
      category: v.category,
      icon: v.icon as IconName,
      frequency: toFrequency(v),
      timesPerDay: v.frequencyKind === 'times_per_week' ? 1 : v.timesPerDay,
      reminderEnabled: v.reminderEnabled,
      reminderTime: v.reminderEnabled ? v.reminderTime : v.reminderTime || undefined,
      xpReward: v.xpReward,
      startDate: v.startDate,
      goal: v.goal.trim() || undefined,
      isActive: habit?.isActive ?? true,
      templateId: habit?.templateId ?? tpl?.id,
      archivedOn: undefined,
    });
    haptics.success();
    toast(isNew ? 'Habitude ajoutée' : 'Modifications enregistrées');
    router.back();
  };

  return (
    <Screen header={<StackHeader title={isNew ? 'Nouvelle habitude' : 'Modifier l’habitude'} modal />}>
      {isNew ? (
        <>
          <FieldLabel>Partir d’un modèle</FieldLabel>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.xs, paddingHorizontal: space.lg }}>
            {HABIT_TEMPLATES.map((t) => (
              <Chip key={t.id} label={t.title} onPress={() => applyTemplate(t)} icon={<Icon name={t.icon} size={15} color={colors.textSecondary} />} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <View style={styles.preview}>
        <View style={[styles.previewIcon, { backgroundColor: colors.primary }]}>
          <Icon name={icon as IconName} size={26} color={colors.onPrimary} />
        </View>
      </View>

      <Controller control={control} name="title" render={({ field }) => (
        <TextField label="Nom" placeholder="Ex. Prière du matin" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.title?.message} maxLength={60} testID="habit-title" />
      )} />
      <Controller control={control} name="description" render={({ field }) => (
        <TextField label="Description" hint="Facultatif" placeholder="Ex. Offrir sa journée à Dieu" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.description?.message} maxLength={140} />
      )} />

      <FieldLabel>Catégorie</FieldLabel>
      <Controller control={control} name="category" render={({ field }) => (
        <View style={styles.wrap}>
          {CATEGORIES.map((c) => <Chip key={c} label={CATEGORY_LABEL[c]} selected={field.value === c} onPress={() => field.onChange(c)} />)}
        </View>
      )} />

      <FieldLabel>Icône</FieldLabel>
      <Controller control={control} name="icon" render={({ field }) => <IconPicker value={field.value} onChange={field.onChange} />} />

      <FieldLabel>Fréquence</FieldLabel>
      <Controller control={control} name="frequencyKind" render={({ field }) => (
        <View style={styles.wrap}>
          {([
            ['daily', 'Tous les jours'],
            ['weekdays', 'Certains jours'],
            ['times_per_week', 'X fois / semaine'],
            ['weekly', '1 fois / semaine'],
            ['every_n_days', 'Personnalisé'],
          ] as const).map(([k, l]) => <Chip key={k} label={l} selected={field.value === k} onPress={() => field.onChange(k)} testID={`freq-${k}`} />)}
        </View>
      )} />
      <View style={{ marginTop: space.md }}>
        {kind === 'weekdays' && (
          <Controller control={control} name="days" render={({ field }) => (
            <>
              <WeekdayPicker value={field.value} onChange={field.onChange} />
              {errors.days ? <Text variant="caption" tone="danger" style={{ marginTop: 6 }}>{errors.days.message}</Text> : null}
            </>
          )} />
        )}
        {kind === 'weekly' && (
          <Controller control={control} name="weeklyDay" render={({ field }) => <WeekdayPicker single value={[field.value]} onChange={(v) => field.onChange(v[0])} />} />
        )}
        {kind === 'times_per_week' && (
          <Controller control={control} name="timesPerWeek" render={({ field }) => <Stepper label="Fois par semaine" value={field.value} onChange={field.onChange} min={1} max={6} suffix="fois / sem." />} />
        )}
        {kind === 'every_n_days' && (
          <Controller control={control} name="interval" render={({ field }) => <Stepper label="Intervalle en jours" value={field.value} onChange={field.onChange} min={2} max={90} suffix="jours" />} />
        )}
      </View>

      {kind !== 'times_per_week' ? (
        <>
          <FieldLabel hint="Ex. 3 pour l’Angélus matin, midi et soir">Occurrences par jour</FieldLabel>
          <Controller control={control} name="timesPerDay" render={({ field }) => <Stepper label="Occurrences par jour" value={field.value} onChange={field.onChange} min={1} max={10} suffix={field.value > 1 ? 'fois' : 'fois'} />} />
        </>
      ) : null}

      <FieldLabel>Rappel</FieldLabel>
      <Group>
        <Controller control={control} name="reminderEnabled" render={({ field }) => (
          <SwitchRow label="Me le rappeler" description="Une notification douce, à l’heure choisie" value={field.value} onValueChange={field.onChange} />
        )} />
      </Group>
      {reminderEnabled ? (
        <Controller control={control} name="reminderTime" render={({ field }) => (
          <View>
            <View style={[styles.wrap, { marginTop: space.sm }]}>
              {['07:00', '07:30', '12:00', '12:30', '18:00', '21:00', '21:30'].map((t) => (
                <Chip key={t} label={t} selected={field.value === t} onPress={() => setValue('reminderTime', t, { shouldValidate: true })} />
              ))}
            </View>
            <TextField
              placeholder="HH:MM"
              value={field.value}
              onChangeText={(t) => field.onChange(t.replace(/[^\d:]/g, '').replace(/^(\d{2})(\d)/, '$1:$2').slice(0, 5))}
              onBlur={field.onBlur}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              error={errors.reminderTime?.message}
              style={{ marginTop: space.sm }}
              accessibilityLabel="Heure du rappel"
            />
          </View>
        )} />
      ) : null}

      <FieldLabel hint="Récompense la régularité, jamais la valeur d’une prière">XP par validation</FieldLabel>
      <Controller control={control} name="xpReward" render={({ field }) => <Stepper label="XP par validation" value={field.value} onChange={field.onChange} min={1} max={50} step={5} suffix="XP" />} />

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

      <Controller control={control} name="goal" render={({ field }) => (
        <TextField label="Objectif" hint="Facultatif — ex. « Prier avant de regarder mon téléphone »" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.goal?.message} maxLength={140} multiline />
      )} />

      <Button label={isNew ? 'Ajouter l’habitude' : 'Enregistrer'} size="lg" onPress={handleSubmit(onSubmit, () => haptics.warning())} loading={isSubmitting} style={{ marginTop: space.xxl }} testID="habit-save" />
      {!isNew && habit ? (
        <Button
          label="Supprimer l’habitude"
          variant="danger"
          icon={<Trash2 size={16} color={colors.danger} />}
          style={{ marginTop: space.sm }}
          onPress={() => confirmDialog('Supprimer cette habitude ?', 'Elle disparaîtra de ta journée. Ton historique et tes XP déjà acquis sont conservés.', () => { archiveHabit(habit.id); router.back(); }, 'Supprimer')}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  preview: { alignItems: 'center', marginTop: space.xl },
  previewIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
