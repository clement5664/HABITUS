import type { ChallengeCompletion, Habit, HabitCompletion, JournalEntry, Preferences, Profile, UserChallenge } from '@/domain/types';

/**
 * Opérations en attente de synchronisation. Chaque opération est idempotente côté
 * serveur (contraintes d'unicité + fonctions SQL) : la rejouer ne crée jamais de doublon d'XP.
 */
export type SyncOp =
  | { kind: 'upsert_habit'; habit: Habit }
  | { kind: 'complete_habit'; completion: HabitCompletion }
  | { kind: 'uncomplete_habit'; habitId: string; date: string; index: number }
  | { kind: 'upsert_user_challenge'; challenge: UserChallenge }
  | { kind: 'challenge_step'; completion: ChallengeCompletion }
  | { kind: 'undo_challenge_step'; userChallengeId: string; attempt: number; date: string }
  | { kind: 'upsert_profile'; profile: Profile; preferences: Preferences }
  | { kind: 'upsert_journal'; entry: JournalEntry }
  | { kind: 'delete_journal'; id: string };

export interface QueuedOp {
  id: string;
  op: SyncOp;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

/** Fusionne les opérations contradictoires (cocher puis décocher = rien à envoyer). */
export function enqueue(queue: QueuedOp[], item: QueuedOp): QueuedOp[] {
  const op = item.op;
  if (op.kind === 'uncomplete_habit') {
    const idx = queue.findIndex(
      (q) => q.op.kind === 'complete_habit' && q.op.completion.habitId === op.habitId && q.op.completion.occurrenceDate === op.date && q.op.completion.occurrenceIndex === op.index,
    );
    if (idx >= 0) return queue.filter((_, i) => i !== idx);
  }
  if (op.kind === 'undo_challenge_step') {
    const idx = queue.findIndex(
      (q) => q.op.kind === 'challenge_step' && q.op.completion.userChallengeId === op.userChallengeId && q.op.completion.attempt === op.attempt && q.op.completion.completionDate === op.date,
    );
    if (idx >= 0) return queue.filter((_, i) => i !== idx);
  }
  // Les upserts d'une même entité se remplacent : seule la dernière version compte.
  const entityKey = (o: SyncOp): string | null => {
    switch (o.kind) {
      case 'upsert_habit': return `habit:${o.habit.id}`;
      case 'upsert_user_challenge': return `uc:${o.challenge.id}`;
      case 'upsert_profile': return 'profile';
      case 'upsert_journal': return `journal:${o.entry.id}`;
      default: return null;
    }
  };
  const k = entityKey(op);
  if (k) {
    const filtered = queue.filter((q) => entityKey(q.op) !== k);
    return [...filtered, item];
  }
  return [...queue, item];
}
