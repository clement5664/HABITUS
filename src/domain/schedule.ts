import { addDays, compareKeys, diffDays, startOfWeek, weekdayOf } from './dates';
import type { ChallengeSchedule, DateKey, Habit, HabitCompletion, HabitFrequency } from './types';

/** Le jour fait-il partie du calendrier "fixe" de l'habitude (hors objectif hebdomadaire) ? */
function matchesFixedSchedule(freq: HabitFrequency, startDate: DateKey, date: DateKey): boolean {
  switch (freq.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return freq.days.includes(weekdayOf(date));
    case 'weekly':
      return weekdayOf(date) === freq.day;
    case 'every_n_days':
      return diffDays(startDate, date) % Math.max(1, freq.interval) === 0;
    case 'times_per_week':
      return true;
  }
}

/** Nombre de validations d'une habitude sur la semaine de `date`, avant ce jour. */
function weeklyCountBefore(
  habit: Habit,
  date: DateKey,
  completions: HabitCompletion[],
  weekStartsOn: 0 | 1,
): number {
  const ws = startOfWeek(date, weekStartsOn);
  const days = new Set<DateKey>();
  for (const c of completions) {
    if (c.habitId !== habit.id) continue;
    if (compareKeys(c.occurrenceDate, ws) >= 0 && compareKeys(c.occurrenceDate, date) < 0) {
      days.add(c.occurrenceDate);
    }
  }
  return days.size;
}

/**
 * Nombre d'occurrences prévues pour une habitude ce jour-là (0 = non concernée).
 * Pour « plusieurs fois par semaine », l'habitude est proposée chaque jour tant que
 * l'objectif hebdomadaire n'est pas atteint (et reste visible le jour où elle a été faite).
 */
export function occurrencesOn(
  habit: Habit,
  date: DateKey,
  completions: HabitCompletion[] = [],
  weekStartsOn: 0 | 1 = 1,
): number {
  if (!habit.isActive || habit.archivedOn) return 0;
  if (compareKeys(date, habit.startDate) < 0) return 0;
  if (!matchesFixedSchedule(habit.frequency, habit.startDate, date)) return 0;
  if (habit.frequency.kind === 'times_per_week') {
    const before = weeklyCountBefore(habit, date, completions, weekStartsOn);
    const doneToday = completions.some((c) => c.habitId === habit.id && c.occurrenceDate === date);
    if (before >= habit.frequency.times && !doneToday) return 0;
    return 1;
  }
  return Math.max(1, habit.timesPerDay);
}

/**
 * Variante historique : on ne connaît pas l'état "actif" passé, on se base donc sur
 * l'existence de l'habitude à cette date (création, archivage) pour ne rien inventer.
 */
export function occurrencesOnHistorical(
  habit: Habit,
  date: DateKey,
  completions: HabitCompletion[],
  weekStartsOn: 0 | 1 = 1,
): number {
  if (compareKeys(date, habit.startDate) < 0) return 0;
  if (habit.archivedOn && compareKeys(date, habit.archivedOn) >= 0) return 0;
  if (!habit.isActive) {
    // Désactivée : on ne compte que les jours réellement validés.
    return completions.some((c) => c.habitId === habit.id && c.occurrenceDate === date) ? 1 : 0;
  }
  if (!matchesFixedSchedule(habit.frequency, habit.startDate, date)) return 0;
  if (habit.frequency.kind === 'times_per_week') {
    return occurrencesOn(habit, date, completions, weekStartsOn);
  }
  return Math.max(1, habit.timesPerDay);
}

export function isChallengeDay(schedule: ChallengeSchedule, date: DateKey): boolean {
  return schedule.kind === 'daily' || schedule.days.includes(weekdayOf(date));
}

/** Prochaine date (incluse) correspondant au calendrier d'un défi. */
export function nextChallengeDay(schedule: ChallengeSchedule, from: DateKey): DateKey {
  for (let i = 0; i < 8; i++) {
    const d = addDays(from, i);
    if (isChallengeDay(schedule, d)) return d;
  }
  return from;
}

/** Nombre d'étapes pour une durée en jours et un calendrier donné. */
export function stepsForDuration(schedule: ChallengeSchedule, startDate: DateKey, durationDays: number): number {
  if (schedule.kind === 'daily') return durationDays;
  let n = 0;
  for (let i = 0; i < durationDays; i++) if (isChallengeDay(schedule, addDays(startDate, i))) n++;
  return Math.max(1, n);
}

export function frequencyLabel(freq: HabitFrequency): string {
  const names = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  switch (freq.kind) {
    case 'daily':
      return 'Tous les jours';
    case 'weekdays': {
      const sorted = [...freq.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
      if (sorted.length === 7) return 'Tous les jours';
      if (sorted.length === 5 && !sorted.includes(0) && !sorted.includes(6)) return 'En semaine';
      return sorted.map((d) => names[d]).join(' · ');
    }
    case 'times_per_week':
      return `${freq.times} fois par semaine`;
    case 'weekly':
      return `Chaque ${['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][freq.day]}`;
    case 'every_n_days':
      return freq.interval === 1 ? 'Tous les jours' : `Tous les ${freq.interval} jours`;
  }
}
