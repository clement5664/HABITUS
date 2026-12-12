import { addDays, compareKeys } from './dates';
import { isChallengeDay, nextChallengeDay } from './schedule';
import type { ChallengeCompletion, DateKey, UserChallenge } from './types';

export interface ChallengeProgress {
  completed: number;
  target: number | null;
  ratio: number;
  stepNumber: number;
  remaining: number | null;
  doneToday: boolean;
  canValidateToday: boolean;
  blockedReason?: 'not_started' | 'not_scheduled' | 'paused' | 'finished' | 'done_today';
  xpEarned: number;
  estimatedEnd: DateKey | null;
  completedDates: Set<DateKey>;
  nextDay: DateKey;
}

/**
 * Progression d'un défi : une étape au plus par jour (local), étapes séquentielles.
 * Manquer un jour ne fait rien perdre : l'étape suivante attend simplement le prochain jour.
 */
export function challengeProgress(uc: UserChallenge, all: ChallengeCompletion[], today: DateKey): ChallengeProgress {
  const mine = all.filter((c) => c.userChallengeId === uc.id && c.attempt === uc.attempt);
  const completedDates = new Set(mine.map((c) => c.completionDate));
  const completed = completedDates.size;
  const target = uc.targetSteps;
  const doneToday = completedDates.has(today);
  let blockedReason: ChallengeProgress['blockedReason'];
  if (uc.status === 'completed' || (target !== null && completed >= target)) blockedReason = 'finished';
  else if (uc.status === 'paused' || uc.status === 'abandoned') blockedReason = 'paused';
  else if (doneToday) blockedReason = 'done_today';
  else if (compareKeys(today, uc.startDate) < 0) blockedReason = 'not_started';
  else if (!isChallengeDay(uc.schedule, today)) blockedReason = 'not_scheduled';

  const xpSteps = mine.reduce((s, c) => s + c.xpAwarded, 0);
  const xpEarned = xpSteps + (uc.status === 'completed' ? uc.xpBonus : 0);

  let estimatedEnd: DateKey | null = null;
  if (target !== null) {
    let left = target - completed;
    let d = compareKeys(today, uc.startDate) < 0 ? uc.startDate : doneToday ? addDays(today, 1) : today;
    if (left <= 0) estimatedEnd = today;
    else {
      let guard = 0;
      while (left > 0 && guard++ < 2000) {
        d = nextChallengeDay(uc.schedule, d);
        left--;
        if (left > 0) d = addDays(d, 1);
      }
      estimatedEnd = d;
    }
  }

  return {
    completed,
    target,
    ratio: target ? Math.min(1, completed / target) : 0,
    stepNumber: target ? Math.min(target, completed + (doneToday ? 0 : 1)) : completed + (doneToday ? 0 : 1),
    remaining: target === null ? null : Math.max(0, target - completed),
    doneToday,
    canValidateToday: !blockedReason,
    blockedReason,
    xpEarned,
    estimatedEnd,
    completedDates,
    nextDay: nextChallengeDay(uc.schedule, compareKeys(today, uc.startDate) < 0 ? uc.startDate : today),
  };
}

export const DIFFICULTY_LABEL = { easy: 'Accessible', medium: 'Régulier', hard: 'Exigeant' } as const;
