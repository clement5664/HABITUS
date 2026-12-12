import type { SupabaseClient } from '@supabase/supabase-js';
import type { ChallengeCompletion, Habit, HabitCompletion, JournalEntry, UserChallenge, XpTransaction } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { getSupabase } from './supabase';
import type { QueuedOp, SyncOp } from './types';

/**
 * Synchronisation "outbox" : les actions locales sont rejouées dans l'ordre sur Supabase.
 * Les opérations sensibles (XP) passent par des fonctions SQL `security definer` qui
 * recalculent les récompenses côté serveur : le client ne peut pas s'attribuer d'XP.
 */
const habitRow = (h: Habit, userId: string) => ({
  id: h.id, user_id: userId, title: h.title, description: h.description ?? null, category: h.category, icon: h.icon,
  frequency: h.frequency, scheduled_days: h.frequency.kind === 'weekdays' ? h.frequency.days : h.frequency.kind === 'weekly' ? [h.frequency.day] : null,
  times_per_day: h.timesPerDay, reminder_time: h.reminderTime ?? null, reminder_enabled: h.reminderEnabled, xp_reward: h.xpReward,
  start_date: h.startDate, goal: h.goal ?? null, is_active: h.isActive, sort_order: h.sortOrder, template_id: h.templateId ?? null,
  archived_on: h.archivedOn ?? null, created_at: h.createdAt, updated_at: h.updatedAt,
});

const ucRow = (u: UserChallenge, userId: string) => ({
  id: u.id, user_id: userId, challenge_id: u.templateId ?? null, custom_title: u.title, description: u.description ?? null,
  category: u.category, image_key: u.image, icon: u.icon, target_steps: u.targetSteps, schedule: u.schedule, daily_goal: u.dailyGoal ?? null,
  linked_habit_id: u.linkedHabitId ?? null, reminder_time: u.reminderTime ?? null, xp_per_step: u.xpPerStep, xp_bonus: u.xpBonus,
  start_date: u.startDate, status: u.status, attempt: u.attempt, steps: u.steps ?? null, completed_at: u.completedAt ?? null,
  created_at: u.createdAt, updated_at: u.updatedAt,
});

async function apply(sb: SupabaseClient, userId: string, op: SyncOp): Promise<void> {
  const check = ({ error }: { error: { message: string } | null }) => {
    if (error) throw new Error(error.message);
  };
  switch (op.kind) {
    case 'upsert_habit':
      return check(await sb.from('habits').upsert(habitRow(op.habit, userId)));
    case 'complete_habit':
      return check(await sb.rpc('complete_habit', { p_completion_id: op.completion.id, p_habit_id: op.completion.habitId, p_date: op.completion.occurrenceDate, p_index: op.completion.occurrenceIndex }));
    case 'uncomplete_habit':
      return check(await sb.rpc('uncomplete_habit', { p_habit_id: op.habitId, p_date: op.date, p_index: op.index }));
    case 'upsert_user_challenge':
      return check(await sb.rpc('upsert_user_challenge', { p_row: ucRow(op.challenge, userId) }));
    case 'challenge_step':
      return check(await sb.rpc('validate_challenge_step', { p_completion_id: op.completion.id, p_user_challenge_id: op.completion.userChallengeId, p_date: op.completion.completionDate }));
    case 'undo_challenge_step':
      return check(await sb.rpc('undo_challenge_step', { p_user_challenge_id: op.userChallengeId, p_date: op.date }));
    case 'upsert_profile':
      check(await sb.from('profiles').upsert({ id: userId, first_name: op.profile.firstName, avatar_url: op.profile.avatarEmoji ?? null, intentions: op.profile.intentions, preferences: op.preferences }));
      return check(await sb.from('notifications_preferences').upsert({ user_id: userId, settings: { enabled: op.preferences.notificationsEnabled, evening: op.preferences.eveningReminderEnabled, eveningTime: op.preferences.eveningReminderTime, challenges: op.preferences.challengeRemindersEnabled } }, { onConflict: 'user_id' }));
    case 'upsert_journal':
      return check(await sb.from('journal_entries').upsert({ id: op.entry.id, user_id: userId, content: op.entry.content, entry_date: op.entry.entryDate, created_at: op.entry.createdAt, updated_at: op.entry.updatedAt }));
    case 'delete_journal':
      return check(await sb.from('journal_entries').delete().eq('id', op.id));
  }
}

let running = false;

export async function flushOutbox(): Promise<{ pushed: number; failed: number }> {
  const sb = getSupabase();
  const st = useAppStore.getState();
  if (!sb || st.mode !== 'account' || running) return { pushed: 0, failed: 0 };
  const { data } = await sb.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return { pushed: 0, failed: 0 };
  running = true;
  let pushed = 0;
  let failed = 0;
  try {
    const queue: QueuedOp[] = [...useAppStore.getState().outbox];
    const done: string[] = [];
    for (const item of queue) {
      try {
        await apply(sb, userId, item.op);
        done.push(item.id);
        pushed++;
      } catch (e) {
        failed++;
        useAppStore.getState().markSyncFailed(item.id, e instanceof Error ? e.message : String(e));
        break; // on conserve l'ordre : on réessaiera plus tard
      }
    }
    if (done.length) useAppStore.getState().markSynced(done, new Date().toISOString());
  } finally {
    running = false;
  }
  return { pushed, failed };
}

/** Récupère l'état serveur (source de vérité pour les XP) et remplace les données locales. */
export async function pullFromServer(): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data: sess } = await sb.auth.getSession();
  const userId = sess.session?.user.id;
  if (!userId) return false;
  const [profile, habits, completions, ucs, ccs, xps, journal] = await Promise.all([
    sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
    sb.from('habits').select('*'),
    sb.from('habit_completions').select('*'),
    sb.from('user_challenges').select('*'),
    sb.from('challenge_completions').select('*'),
    sb.from('xp_transactions').select('*'),
    sb.from('journal_entries').select('*'),
  ]);
  const err = [profile, habits, completions, ucs, ccs, xps, journal].find((r) => r.error);
  if (err?.error) throw new Error(err.error.message);
  const h: Habit[] = (habits.data ?? []).map((r: any) => ({
    id: r.id, title: r.title, description: r.description ?? undefined, category: r.category, icon: r.icon, frequency: r.frequency,
    timesPerDay: r.times_per_day, reminderTime: r.reminder_time?.slice(0, 5) ?? undefined, reminderEnabled: r.reminder_enabled, xpReward: r.xp_reward,
    startDate: r.start_date, goal: r.goal ?? undefined, isActive: r.is_active, sortOrder: r.sort_order, templateId: r.template_id ?? undefined,
    archivedOn: r.archived_on ?? undefined, createdAt: r.created_at, updatedAt: r.updated_at,
  }));
  const c: HabitCompletion[] = (completions.data ?? []).map((r: any) => ({ id: r.id, habitId: r.habit_id, occurrenceDate: r.occurrence_date, occurrenceIndex: r.occurrence_index, completedAt: r.completed_at, xpAwarded: r.xp_awarded }));
  const u: UserChallenge[] = (ucs.data ?? []).map((r: any) => ({
    id: r.id, templateId: r.challenge_id ?? undefined, title: r.custom_title, description: r.description ?? undefined, category: r.category, image: r.image_key, icon: r.icon,
    targetSteps: r.target_steps, schedule: r.schedule, dailyGoal: r.daily_goal ?? undefined, linkedHabitId: r.linked_habit_id ?? undefined, reminderTime: r.reminder_time?.slice(0, 5) ?? undefined,
    xpPerStep: r.xp_per_step, xpBonus: r.xp_bonus, startDate: r.start_date, status: r.status, attempt: r.attempt, steps: r.steps ?? undefined, completedAt: r.completed_at ?? undefined,
    createdAt: r.created_at, updatedAt: r.updated_at,
  }));
  const cc: ChallengeCompletion[] = (ccs.data ?? []).map((r: any) => ({ id: r.id, userChallengeId: r.user_challenge_id, attempt: r.attempt, completionDate: r.completion_date, completedAt: r.completed_at, xpAwarded: r.xp_awarded }));
  const l: XpTransaction[] = (xps.data ?? []).map((r: any) => ({ id: r.id, amount: r.amount, sourceType: r.source_type, sourceKey: r.source_key, createdAt: r.created_at, date: r.occurrence_date }));
  const j: JournalEntry[] = (journal.data ?? []).map((r: any) => ({ id: r.id, entryDate: r.entry_date, content: r.content, createdAt: r.created_at, updatedAt: r.updated_at }));
  const st = useAppStore.getState();
  const p: any = profile.data;
  st.replaceFromServer({
    habits: h, completions: c, userChallenges: u, challengeCompletions: cc, ledger: l, journal: j,
    ...(p ? { profile: { firstName: p.first_name ?? '', avatarEmoji: p.avatar_url ?? undefined, intentions: p.intentions ?? [], createdAt: p.created_at }, preferences: { ...st.preferences, ...(p.preferences ?? {}) } } : {}),
  });
  return true;
}

/** À la première connexion : envoie les données locales existantes vers le compte. */
export function queueFullUpload() {
  const st = useAppStore.getState();
  const ops: SyncOp[] = [
    { kind: 'upsert_profile', profile: st.profile, preferences: st.preferences },
    ...st.habits.map((habit) => ({ kind: 'upsert_habit', habit }) as SyncOp),
    ...st.userChallenges.map((challenge) => ({ kind: 'upsert_user_challenge', challenge: { ...challenge, status: challenge.status === 'completed' ? 'active' : challenge.status } }) as SyncOp),
    ...st.completions.map((completion) => ({ kind: 'complete_habit', completion }) as SyncOp),
    ...st.challengeCompletions.filter((c) => st.userChallenges.find((u) => u.id === c.userChallengeId)?.attempt === c.attempt).map((completion) => ({ kind: 'challenge_step', completion }) as SyncOp),
    ...st.journal.map((entry) => ({ kind: 'upsert_journal', entry }) as SyncOp),
  ];
  useAppStore.setState({
    outbox: ops.map((op, i) => ({ id: `${Date.now()}-${i}`, op, createdAt: new Date().toISOString(), attempts: 0 })),
  });
}
