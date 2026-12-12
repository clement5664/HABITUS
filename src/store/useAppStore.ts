import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { earnedBadgeIds } from '@/domain/badges';
import { addDays, todayKey } from '@/domain/dates';
import {
  type CoreData,
  RuleError,
  toggleHabit as engineToggle,
  undoChallengeStep as engineUndoStep,
  validateChallengeStep as engineValidateStep,
} from '@/domain/engine';
import { uuid } from '@/domain/id';
import { liturgicalWindow } from '@/domain/liturgy';
import { stepsForDuration } from '@/domain/schedule';
import type {
  ChallengeSchedule, DateKey, Habit, Intention, JournalEntry, Preferences, Profile, UserBadge, UserChallenge,
} from '@/domain/types';
import { levelForXp, totalXp } from '@/domain/xp';
import { challengeTemplateById } from '@/data/challenges';
import { buildDemoData, habitFromTemplate, userChallengeFromTemplate } from '@/data/demo';
import { enqueue, type QueuedOp, type SyncOp } from '@/sync/types';
import { persistStorage } from './storage';

export type AppMode = 'local' | 'demo' | 'account';

export type Celebration =
  | { id: string; kind: 'badge'; badgeId: string }
  | { id: string; kind: 'level'; level: number }
  | { id: string; kind: 'challenge'; challengeId: string; title: string; xp: number };

interface PersistedData extends CoreData {
  profile: Profile;
  preferences: Preferences;
  badges: UserBadge[];
  journal: JournalEntry[];
}

export interface AppState extends PersistedData {
  schemaVersion: number;
  hydrated: boolean;
  onboarded: boolean;
  mode: AppMode;
  /** Données réelles mises de côté pendant la démo : jamais mélangées. */
  stashedUserData: (PersistedData & { onboarded: boolean; mode: AppMode }) | null;
  outbox: QueuedOp[];
  lastSyncAt: string | null;
  syncError: string | null;
  celebrations: Celebration[];
  dayCelebratedOn: DateKey | null;
  pendingIntentions: Intention[];

  // Actions
  completeOnboarding: (input: OnboardingInput) => void;
  startDemo: () => void;
  resetDemo: () => void;
  leaveDemo: () => void;
  toggleHabit: (habitId: string, date: DateKey, index?: number) => { ok: true; completed: boolean; xp: number } | { ok: false; error: string };
  upsertHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'updatedAt' | 'sortOrder'> & { id?: string }) => Habit;
  archiveHabit: (id: string) => void;
  setHabitActive: (id: string, active: boolean) => void;
  reorderHabits: (orderedIds: string[]) => void;
  startChallenge: (templateId: string, opts?: { linkHabitId?: string }) => UserChallenge | null;
  createCustomChallenge: (input: CustomChallengeInput) => UserChallenge;
  updateChallenge: (id: string, patch: Partial<Pick<UserChallenge, 'title' | 'description' | 'dailyGoal' | 'targetSteps' | 'reminderTime' | 'schedule' | 'xpPerStep'>>) => void;
  validateChallengeDay: (id: string, date?: DateKey) => { ok: true; xp: number; finished: boolean } | { ok: false; error: string };
  undoChallengeDay: (id: string, date?: DateKey) => void;
  setChallengeStatus: (id: string, status: 'active' | 'paused' | 'abandoned') => void;
  restartChallenge: (id: string) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  saveJournal: (date: DateKey, content: string) => void;
  dismissCelebration: (id: string) => void;
  // Sync
  markSynced: (ids: string[], at: string) => void;
  markSyncFailed: (id: string, error: string) => void;
  replaceFromServer: (data: Partial<PersistedData>) => void;
  setMode: (mode: AppMode) => void;
  wipeAllData: () => void;
}

export interface OnboardingInput {
  firstName: string;
  intentions: Intention[];
  habitTemplateIds: string[];
  challengeTemplateId?: string;
}

export interface CustomChallengeInput {
  title: string;
  description?: string;
  linkedHabitId?: string;
  durationDays: number | null;
  schedule: ChallengeSchedule;
  dailyGoal?: string;
  startDate: DateKey;
  reminderTime?: string;
  xpPerStep: number;
  icon?: UserChallenge['icon'];
  image?: UserChallenge['image'];
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'light',
  language: 'fr',
  liturgicalRegion: 'fr',
  notificationsEnabled: true,
  eveningReminderEnabled: false,
  eveningReminderTime: '21:00',
  challengeRemindersEnabled: true,
  haptics: true,
  weekStartsOn: 1,
};

const emptyData = (): PersistedData => ({
  habits: [],
  completions: [],
  userChallenges: [],
  challengeCompletions: [],
  ledger: [],
  badges: [],
  journal: [],
  profile: { firstName: '', intentions: [], createdAt: new Date().toISOString() },
  preferences: { ...DEFAULT_PREFERENCES },
});

const coreOf = (s: CoreData): CoreData => ({
  habits: s.habits,
  completions: s.completions,
  userChallenges: s.userChallenges,
  challengeCompletions: s.challengeCompletions,
  ledger: s.ledger,
});

const ERROR_MESSAGES: Record<string, string> = {
  future_date: 'Ce jour n’est pas encore arrivé.',
  too_old: 'On ne peut rattraper que la veille.',
  not_scheduled: 'Cette habitude n’est pas prévue ce jour-là.',
  unknown_habit: 'Habitude introuvable.',
  unknown_challenge: 'Défi introuvable.',
  challenge_locked: 'Ce défi n’accepte pas de validation pour le moment.',
  already_done: 'L’étape du jour est déjà validée.',
};

export const errorMessage = (e: unknown) =>
  e instanceof RuleError ? ERROR_MESSAGES[e.code] ?? e.code : e instanceof Error ? e.message : 'Erreur inattendue';

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      /** File d'attente de synchronisation (inactive en démo et hors compte). */
      const queue = (ops: SyncOp[]) => {
        if (get().mode !== 'account') return;
        let outbox = get().outbox;
        for (const op of ops) outbox = enqueue(outbox, { id: uuid(), op, createdAt: new Date().toISOString(), attempts: 0 });
        set({ outbox });
      };

      /** Après chaque mutation : badges, niveaux et petites célébrations. */
      const afterMutation = (prevXp: number) => {
        const s = get();
        const earned = earnedBadgeIds(s);
        const owned = new Set(s.badges.map((b) => b.badgeId));
        const fresh = earned.filter((id) => !owned.has(id));
        const celebrations = [...s.celebrations];
        let badges = s.badges;
        if (fresh.length) {
          const now = new Date().toISOString();
          badges = [...badges, ...fresh.map((badgeId) => ({ badgeId, unlockedAt: now }))];
          for (const badgeId of fresh) celebrations.push({ id: uuid(), kind: 'badge', badgeId });
        }
        const newXp = totalXp(s.ledger);
        const before = levelForXp(prevXp);
        const after = levelForXp(newXp);
        if (after > before) celebrations.push({ id: uuid(), kind: 'level', level: after });
        set({ badges, celebrations });
      };

      return {
        ...emptyData(),
        schemaVersion: 1,
        hydrated: false,
        onboarded: false,
        mode: 'local',
        stashedUserData: null,
        outbox: [],
        lastSyncAt: null,
        syncError: null,
        celebrations: [],
        dayCelebratedOn: null,
        pendingIntentions: [],

        completeOnboarding: ({ firstName, intentions, habitTemplateIds, challengeTemplateId }) => {
          const now = new Date();
          const iso = now.toISOString();
          const today = todayKey(now);
          const habits = habitTemplateIds.map((id, i) => habitFromTemplate(id, i, today, iso));
          const userChallenges: UserChallenge[] = [];
          if (challengeTemplateId) {
            const uc = userChallengeFromTemplate(challengeTemplateId, today, iso);
            const t = challengeTemplateById(challengeTemplateId);
            const linked = habits.find((h) => h.templateId === t?.linkedHabitTemplate);
            if (linked) uc.linkedHabitId = linked.id;
            userChallenges.push(uc);
          }
          const profile: Profile = { firstName: firstName.trim(), intentions, createdAt: iso };
          set({ ...emptyData(), profile, habits, userChallenges, onboarded: true, mode: get().mode === 'demo' ? 'local' : get().mode, stashedUserData: null });
          queue([
            { kind: 'upsert_profile', profile, preferences: get().preferences },
            ...habits.map((habit) => ({ kind: 'upsert_habit', habit }) as SyncOp),
            ...userChallenges.map((challenge) => ({ kind: 'upsert_user_challenge', challenge }) as SyncOp),
          ]);
        },

        startDemo: () => {
          const s = get();
          const stash = s.mode !== 'demo' && s.onboarded
            ? { habits: s.habits, completions: s.completions, userChallenges: s.userChallenges, challengeCompletions: s.challengeCompletions, ledger: s.ledger, badges: s.badges, journal: s.journal, profile: s.profile, preferences: s.preferences, onboarded: s.onboarded, mode: s.mode }
            : s.stashedUserData;
          const core = buildDemoData();
          const data: PersistedData = {
            ...emptyData(),
            ...core,
            preferences: { ...s.preferences },
            profile: { firstName: 'Clément', intentions: ['pray_regularly', 'read_bible', 'discover_rosary'], createdAt: `${addDays(todayKey(), -30)}T09:00:00.000Z` },
          };
          set({ ...data, mode: 'demo', onboarded: true, stashedUserData: stash ?? null, celebrations: [] });
          // Badges de la démo : débloqués silencieusement, avec des dates plausibles
          const earned = earnedBadgeIds(get());
          set({ badges: earned.map((badgeId, i) => ({ badgeId, unlockedAt: `${addDays(todayKey(), -25 + i * 3)}T18:00:00.000Z` })) });
        },

        resetDemo: () => {
          if (get().mode !== 'demo') return;
          get().startDemo();
        },

        leaveDemo: () => {
          const st = get().stashedUserData;
          if (st) {
            const { onboarded, mode, ...data } = st;
            set({ ...data, onboarded, mode, stashedUserData: null, celebrations: [] });
          } else {
            set({ ...emptyData(), onboarded: false, mode: 'local', stashedUserData: null, celebrations: [] });
          }
        },

        toggleHabit: (habitId, date, index = 0) => {
          const s = get();
          const prevXp = totalXp(s.ledger);
          try {
            const res = engineToggle(coreOf(s), habitId, date, index, { weekStartsOn: s.preferences.weekStartsOn });
            set(res.data);
            if (res.completed && res.completion) queue([{ kind: 'complete_habit', completion: res.completion }]);
            else queue([{ kind: 'uncomplete_habit', habitId, date, index }]);
            afterMutation(prevXp);
            return { ok: true, completed: res.completed, xp: res.xpDelta };
          } catch (e) {
            return { ok: false, error: errorMessage(e) };
          }
        },

        upsertHabit: (input) => {
          const now = new Date().toISOString();
          const s = get();
          const existing = input.id ? s.habits.find((h) => h.id === input.id) : undefined;
          const habit: Habit = existing
            ? { ...existing, ...input, id: existing.id, updatedAt: now }
            : { ...input, id: uuid(), createdAt: now, updatedAt: now, sortOrder: s.habits.length } as Habit;
          set({ habits: existing ? s.habits.map((h) => (h.id === habit.id ? habit : h)) : [...s.habits, habit] });
          queue([{ kind: 'upsert_habit', habit }]);
          return habit;
        },

        archiveHabit: (id) => {
          // Suppression douce : l'historique et les XP déjà acquis restent intacts.
          const now = new Date().toISOString();
          const habits = get().habits.map((h) => (h.id === id ? { ...h, archivedOn: todayKey(), isActive: false, updatedAt: now } : h));
          set({ habits });
          const h = habits.find((x) => x.id === id);
          if (h) queue([{ kind: 'upsert_habit', habit: h }]);
        },

        setHabitActive: (id, active) => {
          const now = new Date().toISOString();
          const habits = get().habits.map((h) => (h.id === id ? { ...h, isActive: active, updatedAt: now } : h));
          set({ habits });
          const h = habits.find((x) => x.id === id);
          if (h) queue([{ kind: 'upsert_habit', habit: h }]);
        },

        reorderHabits: (orderedIds) => {
          const pos = new Map(orderedIds.map((id, i) => [id, i]));
          const now = new Date().toISOString();
          const habits = get().habits.map((h) => (pos.has(h.id) && pos.get(h.id) !== h.sortOrder ? { ...h, sortOrder: pos.get(h.id)!, updatedAt: now } : h));
          set({ habits });
          queue(habits.filter((h) => pos.has(h.id)).map((habit) => ({ kind: 'upsert_habit', habit }) as SyncOp));
        },

        startChallenge: (templateId, opts) => {
          const t = challengeTemplateById(templateId);
          if (!t) return null;
          const s = get();
          const today = todayKey();
          let target = t.durationDays;
          if (t.liturgicalWindow) {
            const w = liturgicalWindow(t.liturgicalWindow, today, s.preferences.liturgicalRegion);
            if (!w.isOpen) return null; // jamais en dehors de la période réelle
            target = Math.min(t.durationDays, w.remainingDays);
          }
          const uc = userChallengeFromTemplate(templateId, today, new Date().toISOString(), target);
          const linked = opts?.linkHabitId ?? s.habits.find((h) => h.templateId === t.linkedHabitTemplate && !h.archivedOn)?.id;
          if (linked) uc.linkedHabitId = linked;
          set({ userChallenges: [...s.userChallenges, uc] });
          queue([{ kind: 'upsert_user_challenge', challenge: uc }]);
          return uc;
        },

        createCustomChallenge: (input) => {
          const now = new Date().toISOString();
          const targetSteps = input.durationDays === null ? null : stepsForDuration(input.schedule, input.startDate, input.durationDays);
          const uc: UserChallenge = {
            id: uuid(), title: input.title.trim(), description: input.description?.trim() || undefined, category: 'spiritual',
            image: input.image ?? 'bridge-path', icon: input.icon ?? 'compass', targetSteps, schedule: input.schedule,
            dailyGoal: input.dailyGoal?.trim() || undefined, linkedHabitId: input.linkedHabitId, reminderTime: input.reminderTime,
            xpPerStep: input.xpPerStep, xpBonus: targetSteps ? Math.min(300, Math.round(targetSteps * input.xpPerStep * 0.5)) : 0,
            startDate: input.startDate, status: 'active', createdAt: now, updatedAt: now, attempt: 1,
          };
          set({ userChallenges: [...get().userChallenges, uc] });
          queue([{ kind: 'upsert_user_challenge', challenge: uc }]);
          return uc;
        },

        updateChallenge: (id, patch) => {
          // Modifier un objectif ne touche jamais aux validations déjà enregistrées.
          const now = new Date().toISOString();
          const userChallenges = get().userChallenges.map((u) => (u.id === id ? { ...u, ...patch, updatedAt: now } : u));
          set({ userChallenges });
          const uc = userChallenges.find((u) => u.id === id);
          if (uc) queue([{ kind: 'upsert_user_challenge', challenge: uc }]);
        },

        validateChallengeDay: (id, date = todayKey()) => {
          const s = get();
          const prevXp = totalXp(s.ledger);
          try {
            const res = engineValidateStep(coreOf(s), id, date);
            set(res.data);
            const uc = res.data.userChallenges.find((u) => u.id === id)!;
            const ops: SyncOp[] = [];
            if (res.completion) ops.push({ kind: 'challenge_step', completion: res.completion });
            if (res.finished) {
              ops.push({ kind: 'upsert_user_challenge', challenge: uc });
              set({ celebrations: [...get().celebrations, { id: uuid(), kind: 'challenge', challengeId: id, title: uc.title, xp: uc.xpBonus }] });
            }
            queue(ops);
            afterMutation(prevXp);
            return { ok: true, xp: res.xpDelta, finished: res.finished };
          } catch (e) {
            return { ok: false, error: errorMessage(e) };
          }
        },

        undoChallengeDay: (id, date = todayKey()) => {
          const s = get();
          try {
            const res = engineUndoStep(coreOf(s), id, date);
            set(res.data);
            const uc = s.userChallenges.find((u) => u.id === id);
            if (uc) queue([{ kind: 'undo_challenge_step', userChallengeId: id, attempt: uc.attempt, date }]);
          } catch {
            /* défi terminé : verrouillé */
          }
        },

        setChallengeStatus: (id, status) => {
          const now = new Date().toISOString();
          const userChallenges = get().userChallenges.map((u) => (u.id === id && u.status !== 'completed' ? { ...u, status, updatedAt: now } : u));
          set({ userChallenges });
          const uc = userChallenges.find((u) => u.id === id);
          if (uc) queue([{ kind: 'upsert_user_challenge', challenge: uc }]);
        },

        restartChallenge: (id) => {
          // Nouvelle tentative : l'historique de la précédente est conservé (attempt).
          const now = new Date().toISOString();
          const s = get();
          const src = s.userChallenges.find((u) => u.id === id);
          if (!src) return;
          let targetSteps = src.targetSteps;
          if (src.templateId) {
            const t = challengeTemplateById(src.templateId);
            if (t?.liturgicalWindow) {
              const w = liturgicalWindow(t.liturgicalWindow, todayKey(), s.preferences.liturgicalRegion);
              if (!w.isOpen) return;
              targetSteps = Math.min(t.durationDays, w.remainingDays);
            }
          }
          const userChallenges = s.userChallenges.map((u) =>
            u.id === id ? { ...u, attempt: u.attempt + 1, status: 'active' as const, startDate: todayKey(), completedAt: undefined, updatedAt: now, targetSteps } : u,
          );
          set({ userChallenges });
          const uc = userChallenges.find((u) => u.id === id);
          if (uc) queue([{ kind: 'upsert_user_challenge', challenge: uc }]);
        },

        updatePreferences: (patch) => {
          const preferences = { ...get().preferences, ...patch };
          set({ preferences });
          queue([{ kind: 'upsert_profile', profile: get().profile, preferences }]);
        },

        updateProfile: (patch) => {
          const profile = { ...get().profile, ...patch };
          set({ profile });
          queue([{ kind: 'upsert_profile', profile, preferences: get().preferences }]);
        },

        saveJournal: (date, content) => {
          const now = new Date().toISOString();
          const s = get();
          const existing = s.journal.find((j) => j.entryDate === date);
          const text = content.trim().slice(0, 4000);
          if (!text) {
            if (existing) {
              set({ journal: s.journal.filter((j) => j !== existing) });
              queue([{ kind: 'delete_journal', id: existing.id }]);
            }
            return;
          }
          const entry: JournalEntry = existing ? { ...existing, content: text, updatedAt: now } : { id: uuid(), entryDate: date, content: text, createdAt: now, updatedAt: now };
          set({ journal: existing ? s.journal.map((j) => (j.id === entry.id ? entry : j)) : [...s.journal, entry] });
          queue([{ kind: 'upsert_journal', entry }]);
        },

        dismissCelebration: (id) => set({ celebrations: get().celebrations.filter((c) => c.id !== id) }),

        markSynced: (ids, at) => set({ outbox: get().outbox.filter((q) => !ids.includes(q.id)), lastSyncAt: at, syncError: null }),
        markSyncFailed: (id, error) =>
          set({ outbox: get().outbox.map((q) => (q.id === id ? { ...q, attempts: q.attempts + 1, lastError: error } : q)), syncError: error }),
        replaceFromServer: (data) => set({ ...data }),
        setMode: (mode) => set({ mode }),
        wipeAllData: () => set({ ...emptyData(), onboarded: false, mode: 'local', stashedUserData: null, outbox: [], celebrations: [], lastSyncAt: null }),
      };
    },
    {
      name: 'habitus-store',
      version: 1,
      storage: persistStorage,
      partialize: ({ hydrated, celebrations, ...rest }) => {
        void hydrated;
        void celebrations;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as Partial<AppState>;
      },
      onRehydrateStorage: () => () => {
        useAppStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Déclenche une célébration discrète lorsque toutes les habitudes du jour sont faites (une fois par jour). */
export function celebrateDayIfNeeded(date: DateKey) {
  const s = useAppStore.getState();
  if (s.dayCelebratedOn === date) return;
  useAppStore.setState({ dayCelebratedOn: date });
}
