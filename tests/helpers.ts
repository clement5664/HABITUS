import type { CoreData } from '@/domain/engine';
import type { Habit, UserChallenge } from '@/domain/types';

export const NOW = new Date(2026, 11, 12, 10, 0, 0); // samedi 12 décembre 2026, 10h locale

export function habit(p: Partial<Habit> = {}): Habit {
  return {
    id: p.id ?? 'h1', title: 'Prière du matin', category: 'prayer', icon: 'sunrise', frequency: { kind: 'daily' }, timesPerDay: 1,
    reminderEnabled: false, xpReward: 15, startDate: '2026-11-01', isActive: true, sortOrder: 0,
    createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', ...p,
  };
}

export function challenge(p: Partial<UserChallenge> = {}): UserChallenge {
  return {
    id: p.id ?? 'c1', title: '7 jours', category: 'prayer', image: 'pier', icon: 'leaf', targetSteps: 3, schedule: { kind: 'daily' },
    xpPerStep: 10, xpBonus: 50, startDate: '2026-12-10', status: 'active', createdAt: '', updatedAt: '', attempt: 1, ...p,
  };
}

export const empty = (p: Partial<CoreData> = {}): CoreData => ({ habits: [], completions: [], userChallenges: [], challengeCompletions: [], ledger: [], ...p });
