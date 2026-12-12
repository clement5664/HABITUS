/**
 * Moteur de règles pur (sans React ni stockage) : toutes les mutations sensibles
 * passent par ici, ce qui les rend testables et garantit l'idempotence des XP.
 * Le serveur Supabase applique les mêmes règles dans des fonctions SQL (security definer).
 */
import { addDays, compareKeys, todayKey } from './dates';
import { challengeProgress } from './challenges';
import { uuid } from './id';
import { occurrencesOn } from './schedule';
import type {
  ChallengeCompletion, DateKey, Habit, HabitCompletion, UserChallenge, XpTransaction,
} from './types';
import { challengeBonusKey, challengeStepKey, habitSourceKey, netBySource } from './xp';

export interface CoreData {
  habits: Habit[];
  completions: HabitCompletion[];
  userChallenges: UserChallenge[];
  challengeCompletions: ChallengeCompletion[];
  ledger: XpTransaction[];
}

export type EngineError =
  | 'future_date'
  | 'too_old'
  | 'not_scheduled'
  | 'unknown_habit'
  | 'unknown_challenge'
  | 'challenge_locked'
  | 'already_done';

export class RuleError extends Error {
  constructor(public code: EngineError) {
    super(code);
  }
}

/** On peut valider aujourd'hui, ou rattraper la veille (oubli de cocher) — pas au-delà. */
export const MAX_BACKFILL_DAYS = 1;

export function assertEditableDate(date: DateKey, now: Date = new Date()) {
  const today = todayKey(now);
  if (compareKeys(date, today) > 0) throw new RuleError('future_date');
  if (compareKeys(date, addDays(today, -MAX_BACKFILL_DAYS)) < 0) throw new RuleError('too_old');
}

const nowIso = (now: Date) => now.toISOString();

export interface ToggleResult {
  data: CoreData;
  completed: boolean;
  xpDelta: number;
  completion?: HabitCompletion;
}

export function toggleHabit(
  data: CoreData,
  habitId: string,
  date: DateKey,
  index: number,
  opts: { now?: Date; weekStartsOn?: 0 | 1 } = {},
): ToggleResult {
  const now = opts.now ?? new Date();
  assertEditableDate(date, now);
  const habit = data.habits.find((h) => h.id === habitId);
  if (!habit) throw new RuleError('unknown_habit');

  const existing = data.completions.find((c) => c.habitId === habitId && c.occurrenceDate === date && c.occurrenceIndex === index);
  const sourceKey = habitSourceKey(habitId, date, index);

  if (existing) {
    // Annulation : on retire la validation et on contre-passe exactement les XP accordés.
    const net = netBySource(data.ledger).get(sourceKey) ?? 0;
    const reversal = Math.min(existing.xpAwarded, Math.max(0, net));
    const ledger = reversal
      ? [...data.ledger, { id: uuid(), amount: -reversal, sourceType: 'habit_reversal' as const, sourceKey, createdAt: nowIso(now), date }]
      : data.ledger;
    return {
      data: { ...data, completions: data.completions.filter((c) => c !== existing), ledger },
      completed: false,
      xpDelta: -reversal,
    };
  }

  const occ = occurrencesOn(habit, date, data.completions, opts.weekStartsOn ?? 1);
  if (occ === 0 || index < 0 || index >= occ) throw new RuleError('not_scheduled');

  const net = netBySource(data.ledger).get(sourceKey) ?? 0;
  const award = net > 0 ? 0 : habit.xpReward; // jamais de double crédit
  const completion: HabitCompletion = {
    id: uuid(), habitId, occurrenceDate: date, occurrenceIndex: index, completedAt: nowIso(now), xpAwarded: award,
  };
  const ledger = award
    ? [...data.ledger, { id: uuid(), amount: award, sourceType: 'habit_completion' as const, sourceKey, createdAt: nowIso(now), date }]
    : data.ledger;
  return { data: { ...data, completions: [...data.completions, completion], ledger }, completed: true, xpDelta: award, completion };
}

export interface StepResult {
  data: CoreData;
  xpDelta: number;
  finished: boolean;
  completion?: ChallengeCompletion;
}

export function validateChallengeStep(data: CoreData, ucId: string, date: DateKey, now: Date = new Date()): StepResult {
  if (date !== todayKey(now)) assertEditableDate(date, now);
  const uc = data.userChallenges.find((u) => u.id === ucId);
  if (!uc) throw new RuleError('unknown_challenge');
  const p = challengeProgress(uc, data.challengeCompletions, date);
  if (!p.canValidateToday) throw new RuleError(p.blockedReason === 'done_today' ? 'already_done' : p.blockedReason === 'not_scheduled' ? 'not_scheduled' : 'challenge_locked');

  const stepKey = challengeStepKey(uc.id, uc.attempt, date);
  const net = netBySource(data.ledger).get(stepKey) ?? 0;
  const award = net > 0 ? 0 : uc.xpPerStep;
  const completion: ChallengeCompletion = { id: uuid(), userChallengeId: uc.id, attempt: uc.attempt, completionDate: date, completedAt: nowIso(now), xpAwarded: award };
  let ledger = award ? [...data.ledger, { id: uuid(), amount: award, sourceType: 'challenge_step' as const, sourceKey: stepKey, createdAt: nowIso(now), date }] : data.ledger;
  let userChallenges = data.userChallenges;
  let xpDelta = award;
  const finished = uc.targetSteps !== null && p.completed + 1 >= uc.targetSteps;
  if (finished) {
    const bonusKey = challengeBonusKey(uc.id, uc.attempt);
    // Le bonus de fin n'est versé qu'une seule fois par tentative, quoi qu'il arrive.
    const already = data.ledger.some((t) => t.sourceKey === bonusKey);
    if (!already && uc.xpBonus > 0) {
      ledger = [...ledger, { id: uuid(), amount: uc.xpBonus, sourceType: 'challenge_bonus', sourceKey: bonusKey, createdAt: nowIso(now), date }];
      xpDelta += uc.xpBonus;
    }
    userChallenges = data.userChallenges.map((u) => (u.id === uc.id ? { ...u, status: 'completed', completedAt: nowIso(now), updatedAt: nowIso(now) } : u));
  }
  return { data: { ...data, challengeCompletions: [...data.challengeCompletions, completion], ledger, userChallenges }, xpDelta, finished, completion };
}

/** Annuler l'étape du jour (erreur de saisie). Impossible une fois le défi terminé. */
export function undoChallengeStep(data: CoreData, ucId: string, date: DateKey, now: Date = new Date()): StepResult {
  assertEditableDate(date, now);
  const uc = data.userChallenges.find((u) => u.id === ucId);
  if (!uc) throw new RuleError('unknown_challenge');
  if (uc.status === 'completed') throw new RuleError('challenge_locked');
  const existing = data.challengeCompletions.find((c) => c.userChallengeId === ucId && c.attempt === uc.attempt && c.completionDate === date);
  if (!existing) return { data, xpDelta: 0, finished: false };
  const key = challengeStepKey(uc.id, uc.attempt, date);
  const net = netBySource(data.ledger).get(key) ?? 0;
  const reversal = Math.min(existing.xpAwarded, Math.max(0, net));
  const ledger = reversal ? [...data.ledger, { id: uuid(), amount: -reversal, sourceType: 'challenge_step_reversal' as const, sourceKey: key, createdAt: nowIso(now), date }] : data.ledger;
  return { data: { ...data, challengeCompletions: data.challengeCompletions.filter((c) => c !== existing), ledger }, xpDelta: -reversal, finished: false };
}
