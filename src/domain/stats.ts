import { addDays, compareKeys, rangeKeys, startOfWeek } from './dates';
import { occurrencesOnHistorical } from './schedule';
import { bestStreak, currentStreak } from './streaks';
import type { ChallengeCompletion, DateKey, Habit, HabitCategory, HabitCompletion, UserChallenge, XpTransaction } from './types';

export interface DayStat {
  date: DateKey;
  due: number;
  done: number;
  ratio: number;
  xp: number;
  challengeSteps: number;
}

export interface StatsInput {
  habits: Habit[];
  completions: HabitCompletion[];
  challengeCompletions: ChallengeCompletion[];
  userChallenges: UserChallenge[];
  ledger: XpTransaction[];
  weekStartsOn: 0 | 1;
}

/** Indexation unique : utilisée par tous les écrans de statistiques. */
export function indexCompletions(completions: HabitCompletion[]) {
  const byDate = new Map<DateKey, HabitCompletion[]>();
  for (const c of completions) {
    const arr = byDate.get(c.occurrenceDate);
    if (arr) arr.push(c);
    else byDate.set(c.occurrenceDate, [c]);
  }
  return byDate;
}

export function activeDays(input: Pick<StatsInput, 'completions' | 'challengeCompletions'>): Set<DateKey> {
  const s = new Set<DateKey>();
  for (const c of input.completions) s.add(c.occurrenceDate);
  for (const c of input.challengeCompletions) s.add(c.completionDate);
  return s;
}

export function dayStats(input: StatsInput, from: DateKey, to: DateKey): DayStat[] {
  const byDate = indexCompletions(input.completions);
  const xpByDate = new Map<DateKey, number>();
  for (const t of input.ledger) xpByDate.set(t.date, (xpByDate.get(t.date) ?? 0) + t.amount);
  const stepsByDate = new Map<DateKey, number>();
  for (const c of input.challengeCompletions) stepsByDate.set(c.completionDate, (stepsByDate.get(c.completionDate) ?? 0) + 1);

  return rangeKeys(from, to).map((date) => {
    const dayCompletions = byDate.get(date) ?? [];
    let due = 0;
    let done = 0;
    for (const h of input.habits) {
      const occ = occurrencesOnHistorical(h, date, input.completions, input.weekStartsOn);
      const d = dayCompletions.filter((c) => c.habitId === h.id).length;
      // Une validation hors calendrier compte comme prévue ET faite : le ratio ne dépasse jamais 100 %.
      due += Math.max(occ, d);
      done += d;
    }
    return {
      date,
      due,
      done,
      ratio: due ? Math.min(1, done / due) : 0,
      xp: Math.max(0, xpByDate.get(date) ?? 0),
      challengeSteps: stepsByDate.get(date) ?? 0,
    };
  });
}

/** Intensité 0–4 pour la heatmap (0 = aucune activité réelle). */
export function intensity(stat: DayStat | undefined): 0 | 1 | 2 | 3 | 4 {
  if (!stat || (stat.done === 0 && stat.challengeSteps === 0)) return 0;
  const r = stat.due ? stat.done / stat.due : 1;
  if (r >= 1) return 4;
  if (r >= 0.66) return 3;
  if (r >= 0.33) return 2;
  return 1;
}

export function overview(input: StatsInput, today: DateKey) {
  const days = activeDays(input);
  return {
    habitsCompleted: input.completions.length,
    challengesCompleted: input.userChallenges.filter((u) => u.status === 'completed').length,
    currentStreak: currentStreak(days, today),
    bestStreak: bestStreak(days),
    activeDays: days.size,
  };
}

export const CATEGORY_LABEL: Record<HabitCategory, string> = {
  prayer: 'Prière',
  bible: 'Bible',
  sacraments: 'Sacrements',
  charity: 'Charité',
  spirituality: 'Spiritualité',
  discipline: 'Discipline',
  community: 'Vie communautaire',
};

export function categoryBreakdown(input: StatsInput, from: DateKey, to: DateKey): { category: HabitCategory; count: number }[] {
  const habitById = new Map(input.habits.map((h) => [h.id, h]));
  const counts = new Map<HabitCategory, number>();
  for (const c of input.completions) {
    if (compareKeys(c.occurrenceDate, from) < 0 || compareKeys(c.occurrenceDate, to) > 0) continue;
    const h = habitById.get(c.habitId);
    if (!h) continue;
    counts.set(h.category, (counts.get(h.category) ?? 0) + 1);
  }
  return [...counts.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count);
}

export function prayersPerMonth(input: StatsInput, months: number, today: DateKey): { month: string; count: number }[] {
  const habitById = new Map(input.habits.map((h) => [h.id, h]));
  const out: { month: string; count: number }[] = [];
  const [y, m] = today.split('-').map(Number);
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const count = input.completions.filter((c) => c.occurrenceDate.startsWith(prefix) && habitById.get(c.habitId)?.category === 'prayer').length;
    out.push({ month: prefix, count });
  }
  return out;
}

export interface WeeklyReview {
  weekStart: DateKey;
  weekEnd: DateKey;
  lines: { habitId: string; title: string; count: number }[];
  challengesCompleted: number;
  challengeSteps: number;
  ratio: number;
  due: number;
  done: number;
  xp: number;
  message: string;
}

/** Bilan de la semaine contenant `date` (lundi → dimanche par défaut). */
export function weeklyReview(input: StatsInput, date: DateKey): WeeklyReview {
  const weekStart = startOfWeek(date, input.weekStartsOn);
  const weekEnd = addDays(weekStart, 6);
  const stats = dayStats(input, weekStart, weekEnd);
  const due = stats.reduce((s, d) => s + d.due, 0);
  const done = stats.reduce((s, d) => s + d.done, 0);
  const xp = stats.reduce((s, d) => s + d.xp, 0);
  const counts = new Map<string, number>();
  for (const c of input.completions) {
    if (compareKeys(c.occurrenceDate, weekStart) >= 0 && compareKeys(c.occurrenceDate, weekEnd) <= 0) {
      counts.set(c.habitId, (counts.get(c.habitId) ?? 0) + 1);
    }
  }
  const lines = input.habits
    .filter((h) => counts.has(h.id))
    .map((h) => ({ habitId: h.id, title: h.title, count: counts.get(h.id)! }))
    .sort((a, b) => b.count - a.count);
  const challengesCompleted = input.userChallenges.filter(
    (u) => u.status === 'completed' && u.completedAt && compareKeys(u.completedAt.slice(0, 10), weekStart) >= 0 && compareKeys(u.completedAt.slice(0, 10), weekEnd) <= 0,
  ).length;
  const challengeSteps = stats.reduce((s, d) => s + d.challengeSteps, 0);
  const ratio = due ? done / due : 0;
  return { weekStart, weekEnd, lines, challengesCompleted, challengeSteps, ratio, due, done, xp, message: reviewMessage(ratio, done) };
}

export function reviewMessage(ratio: number, done: number): string {
  if (done === 0) return 'Une nouvelle semaine s’ouvre. Tu peux toujours reprendre ton chemin, un petit pas après l’autre.';
  if (ratio >= 0.9) return 'Une belle semaine de fidélité. Rends grâce pour ces moments offerts à Dieu.';
  if (ratio >= 0.6) return 'Ta régularité grandit. Chaque jour est une nouvelle occasion d’avancer.';
  if (ratio >= 0.3) return 'Tu as pris du temps pour Dieu cette semaine. Un petit pas compte aussi.';
  return 'Chaque moment donné à Dieu a de la valeur. La régularité se construit petit à petit.';
}
