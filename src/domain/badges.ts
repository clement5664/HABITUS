import type { ChallengeCompletion, Habit, HabitCompletion, UserChallenge } from './types';
import { activeDays } from './stats';
import { bestStreak } from './streaks';

export type BadgeTier = 'bronze' | 'silver' | 'gold';

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  icon: 'feather' | 'sunrise' | 'book-open' | 'circle-dot' | 'mountain' | 'flame' | 'leaf' | 'star';
  tier: BadgeTier;
  /** Progression [0..1] et libellé. */
  evaluate: (ctx: BadgeContext) => { value: number; target: number };
}

export interface BadgeContext {
  habits: Habit[];
  completions: HabitCompletion[];
  challengeCompletions: ChallengeCompletion[];
  userChallenges: UserChallenge[];
}

const isRosary = (h: Habit | undefined) => !!h && (h.templateId === 'rosary' || /chapelet|rosaire/i.test(h.title));

export const BADGES: BadgeDef[] = [
  {
    id: 'first_prayer',
    name: 'Premier pas',
    description: 'Valider ta première prière.',
    icon: 'feather',
    tier: 'bronze',
    evaluate: ({ habits, completions }) => {
      const prayerIds = new Set(habits.filter((h) => h.category === 'prayer').map((h) => h.id));
      return { value: completions.some((c) => prayerIds.has(c.habitId)) ? 1 : 0, target: 1 };
    },
  },
  {
    id: 'first_week',
    name: 'Une semaine entière',
    description: 'Sept jours consécutifs avec Dieu.',
    icon: 'sunrise',
    tier: 'bronze',
    evaluate: (ctx) => ({ value: Math.min(7, bestStreak(activeDays(ctx))), target: 7 }),
  },
  {
    id: 'bible_7',
    name: 'Lampe pour mes pas',
    description: 'Lire la Bible pendant 7 jours.',
    icon: 'book-open',
    tier: 'silver',
    evaluate: ({ habits, completions }) => {
      const ids = new Set(habits.filter((h) => h.category === 'bible').map((h) => h.id));
      const days = new Set(completions.filter((c) => ids.has(c.habitId)).map((c) => c.occurrenceDate));
      return { value: Math.min(7, days.size), target: 7 };
    },
  },
  {
    id: 'first_rosary',
    name: 'Premier chapelet',
    description: 'Prier ton premier chapelet.',
    icon: 'circle-dot',
    tier: 'bronze',
    evaluate: ({ habits, completions, userChallenges, challengeCompletions }) => {
      const byId = new Map(habits.map((h) => [h.id, h]));
      const habitDone = completions.some((c) => isRosary(byId.get(c.habitId)));
      const rosaryChallenges = new Set(userChallenges.filter((u) => /chapelet|rosaire/i.test(u.title)).map((u) => u.id));
      const challengeDone = challengeCompletions.some((c) => rosaryChallenges.has(c.userChallengeId));
      return { value: habitDone || challengeDone ? 1 : 0, target: 1 };
    },
  },
  {
    id: 'first_challenge',
    name: 'Promesse tenue',
    description: 'Terminer ton premier défi.',
    icon: 'mountain',
    tier: 'silver',
    evaluate: ({ userChallenges }) => ({ value: Math.min(1, userChallenges.filter((u) => u.status === 'completed').length), target: 1 }),
  },
  {
    id: 'streak_30',
    name: 'Persévérance',
    description: '30 jours consécutifs de régularité.',
    icon: 'flame',
    tier: 'gold',
    evaluate: (ctx) => ({ value: Math.min(30, bestStreak(activeDays(ctx))), target: 30 }),
  },
  {
    id: 'habits_100',
    name: 'Cent petits pas',
    description: 'Accomplir 100 habitudes.',
    icon: 'leaf',
    tier: 'gold',
    evaluate: ({ completions }) => ({ value: Math.min(100, completions.length), target: 100 }),
  },
  {
    id: 'challenges_10',
    name: 'Bâtisseur',
    description: 'Terminer 10 défis.',
    icon: 'star',
    tier: 'gold',
    evaluate: ({ userChallenges }) => ({ value: Math.min(10, userChallenges.filter((u) => u.status === 'completed').length), target: 10 }),
  },
];

export function earnedBadgeIds(ctx: BadgeContext): string[] {
  return BADGES.filter((b) => {
    const { value, target } = b.evaluate(ctx);
    return value >= target;
  }).map((b) => b.id);
}
