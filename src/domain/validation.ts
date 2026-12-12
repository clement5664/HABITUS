import { z } from 'zod';
import { isDateKey, isValidTime } from './dates';

const time = z.string().refine((s) => s === '' || isValidTime(s), 'Heure au format HH:MM (ex. 07:30)');
const weekday = z.number().int().min(0).max(6);

export const habitFormSchema = z
  .object({
    title: z.string().trim().min(2, 'Au moins 2 caractères').max(60, '60 caractères maximum'),
    description: z.string().trim().max(140, '140 caractères maximum'),
    category: z.enum(['prayer', 'bible', 'sacraments', 'charity', 'spirituality', 'discipline', 'community']),
    icon: z.string().min(1),
    frequencyKind: z.enum(['daily', 'weekdays', 'times_per_week', 'weekly', 'every_n_days']),
    days: z.array(weekday),
    timesPerWeek: z.number().int().min(1).max(6),
    weeklyDay: weekday,
    interval: z.number().int().min(2, 'Au moins tous les 2 jours').max(90, '90 jours maximum'),
    timesPerDay: z.number().int().min(1).max(10),
    reminderEnabled: z.boolean(),
    reminderTime: time,
    xpReward: z.number({ message: 'Nombre attendu' }).int('Nombre entier').min(1, 'Minimum 1 XP').max(50, 'Maximum 50 XP'),
    startDate: z.string().refine(isDateKey, 'Date au format AAAA-MM-JJ'),
    goal: z.string().trim().max(140, '140 caractères maximum'),
  })
  .superRefine((v, ctx) => {
    if (v.frequencyKind === 'weekdays' && v.days.length === 0) ctx.addIssue({ code: 'custom', path: ['days'], message: 'Choisis au moins un jour' });
    if (v.reminderEnabled && !v.reminderTime) ctx.addIssue({ code: 'custom', path: ['reminderTime'], message: 'Indique une heure de rappel' });
  });

export type HabitFormValues = z.infer<typeof habitFormSchema>;

export const challengeFormSchema = z
  .object({
    title: z.string().trim().min(3, 'Au moins 3 caractères').max(80, '80 caractères maximum'),
    description: z.string().trim().max(280, '280 caractères maximum'),
    linkedHabitId: z.string(),
    durationMode: z.enum(['days', 'weeks', 'months', 'open']),
    durationValue: z.number({ message: 'Nombre attendu' }).int('Nombre entier').min(1, 'Minimum 1').max(365, 'Maximum 365'),
    scheduleKind: z.enum(['daily', 'weekdays']),
    days: z.array(weekday),
    dailyGoal: z.string().trim().max(140, '140 caractères maximum'),
    startDate: z.string().refine(isDateKey, 'Date au format AAAA-MM-JJ'),
    reminderTime: time,
    xpPerStep: z.number({ message: 'Nombre attendu' }).int('Nombre entier').min(1, 'Minimum 1 XP').max(50, 'Maximum 50 XP'),
    image: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.scheduleKind === 'weekdays' && v.days.length === 0) ctx.addIssue({ code: 'custom', path: ['days'], message: 'Choisis au moins un jour' });
    const totalDays = v.durationMode === 'weeks' ? v.durationValue * 7 : v.durationMode === 'months' ? v.durationValue * 30 : v.durationValue;
    if (v.durationMode !== 'open' && totalDays > 366) ctx.addIssue({ code: 'custom', path: ['durationValue'], message: 'Un an maximum' });
  });

export type ChallengeFormValues = z.infer<typeof challengeFormSchema>;

export const firstNameSchema = z.string().trim().max(40).regex(/^[\p{L}\p{M}' -]*$/u, 'Lettres uniquement');
export const emailSchema = z.string().trim().email('Adresse e-mail invalide');
export const passwordSchema = z.string().min(8, '8 caractères minimum').max(72);
