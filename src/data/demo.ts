import { addDays, diffDays, todayKey, weekdayOf } from '@/domain/dates';
import { uuid } from '@/domain/id';
import type { CoreData } from '@/domain/engine';
import type { ChallengeCompletion, Habit, HabitCompletion, UserChallenge, XpTransaction } from '@/domain/types';
import { challengeBonusKey, challengeStepKey, habitSourceKey } from '@/domain/xp';
import { challengeTemplateById } from './challenges';
import { DEFAULT_HABIT_IDS, templateById } from './habitTemplates';
import { liturgicalWindow } from '@/domain/liturgy';

/** PRNG déterministe : la démo est identique à chaque réinitialisation. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function habitFromTemplate(templateId: string, sortOrder: number, startDate: string, nowIso: string): Habit {
  const t = templateById(templateId);
  if (!t) throw new Error(`Modèle inconnu : ${templateId}`);
  return {
    id: uuid(), title: t.title, description: t.description, category: t.category, icon: t.icon,
    frequency: t.frequency ?? { kind: 'daily' }, timesPerDay: 1, reminderTime: t.reminderTime, reminderEnabled: !!t.reminderTime,
    xpReward: t.xp, startDate, isActive: true, sortOrder, createdAt: nowIso, updatedAt: nowIso, templateId: t.id,
  };
}

export function userChallengeFromTemplate(templateId: string, startDate: string, nowIso: string, targetOverride?: number): UserChallenge {
  const t = challengeTemplateById(templateId);
  if (!t) throw new Error(`Défi inconnu : ${templateId}`);
  return {
    id: uuid(), templateId: t.id, title: t.title, description: t.description, category: t.category, image: t.image, icon: t.icon,
    targetSteps: targetOverride ?? t.durationDays, schedule: { kind: 'daily' }, xpPerStep: t.xpPerDay, xpBonus: t.xpBonus,
    startDate, status: 'active', createdAt: nowIso, updatedAt: nowIso, attempt: 1, steps: t.steps,
  };
}

/** 30 jours d'historique réaliste (avec des jours plus légers : rien n'est parfait). */
export function buildDemoData(now: Date = new Date()): CoreData {
  const rand = mulberry32(20241212);
  const today = todayKey(now);
  const start = addDays(today, -30);
  const iso = now.toISOString();
  const habits = DEFAULT_HABIT_IDS.map((id, i) => habitFromTemplate(id, i, start, iso));
  // Une habitude hebdomadaire supplémentaire, désactivable, pour montrer la diversité
  const mass = habitFromTemplate('mass_sunday', habits.length, start, iso);
  habits.push(mass);
  const rosary = habitFromTemplate('rosary', habits.length, start, iso);
  rosary.isActive = false; // ajoutée puis mise en pause : visible dans « Gérer »
  habits.push(rosary);

  const completions: HabitCompletion[] = [];
  const ledger: XpTransaction[] = [];
  const probs = [0.86, 0.55, 0.7, 0.8, 0.62];
  for (let i = 30; i >= 1; i--) {
    const date = addDays(today, -i);
    const restDay = i === 9; // une vraie pause : la série repart ensuite, sans rien perdre
    const lightDay = restDay || rand() < 0.08;
    habits.slice(0, 5).forEach((h, idx) => {
      if (lightDay) return;
      if (rand() < probs[idx] + (i < 10 ? 0.08 : 0)) {
        const key = habitSourceKey(h.id, date, 0);
        completions.push({ id: uuid(), habitId: h.id, occurrenceDate: date, occurrenceIndex: 0, completedAt: `${date}T08:00:00.000Z`, xpAwarded: h.xpReward });
        ledger.push({ id: uuid(), amount: h.xpReward, sourceType: 'habit_completion', sourceKey: key, createdAt: `${date}T08:00:00.000Z`, date });
      }
    });
    if (!restDay && weekdayOf(date) === 0 && rand() < 0.9) {
      completions.push({ id: uuid(), habitId: mass.id, occurrenceDate: date, occurrenceIndex: 0, completedAt: `${date}T10:30:00.000Z`, xpAwarded: mass.xpReward });
      ledger.push({ id: uuid(), amount: mass.xpReward, sourceType: 'habit_completion', sourceKey: habitSourceKey(mass.id, date, 0), createdAt: `${date}T10:30:00.000Z`, date });
    }
  }
  // Aujourd'hui : prière du matin déjà faite
  const morning = habits[0];
  completions.push({ id: uuid(), habitId: morning.id, occurrenceDate: today, occurrenceIndex: 0, completedAt: iso, xpAwarded: morning.xpReward });
  ledger.push({ id: uuid(), amount: morning.xpReward, sourceType: 'habit_completion', sourceKey: habitSourceKey(morning.id, today, 0), createdAt: iso, date: today });

  const userChallenges: UserChallenge[] = [];
  const challengeCompletions: ChallengeCompletion[] = [];
  const addSteps = (uc: UserChallenge, dates: string[]) => {
    for (const d of dates) {
      challengeCompletions.push({ id: uuid(), userChallengeId: uc.id, attempt: uc.attempt, completionDate: d, completedAt: `${d}T19:00:00.000Z`, xpAwarded: uc.xpPerStep });
      ledger.push({ id: uuid(), amount: uc.xpPerStep, sourceType: 'challenge_step', sourceKey: challengeStepKey(uc.id, uc.attempt, d), createdAt: `${d}T19:00:00.000Z`, date: d });
    }
  };

  // 1) 30 jours avec le chapelet — en cours (11 étapes, un jour manqué sans rien perdre)
  const rosaryStart = addDays(today, -12);
  const rosaryUc = userChallengeFromTemplate('rosary-30', rosaryStart, iso);
  userChallenges.push(rosaryUc);
  addSteps(rosaryUc, Array.from({ length: 12 }, (_, i) => addDays(rosaryStart, i)).filter((d) => d !== addDays(today, -9)));

  // 2) Défi liturgique en cours si la période est ouverte (ex. Avent), sinon 7 jours dans l'Évangile
  const advent = liturgicalWindow('advent', today);
  if (advent.isOpen) {
    const total = diffDays(advent.start, advent.end) + 1;
    const uc = userChallengeFromTemplate('advent', advent.start, iso, total);
    userChallenges.push(uc);
    const done: string[] = [];
    for (let d = advent.start; d < today; d = addDays(d, 1)) if (d !== addDays(today, -9) && rand() < 0.8) done.push(d);
    addSteps(uc, done);
  } else {
    const s = addDays(today, -3);
    const uc = userChallengeFromTemplate('gospel-7', s, iso);
    userChallenges.push(uc);
    addSteps(uc, [s, addDays(s, 1), addDays(s, 2)]);
  }

  // 3) 7 jours de gratitude — terminé il y a trois semaines
  const gStart = addDays(today, -28);
  const g = userChallengeFromTemplate('gratitude-7', gStart, iso);
  const gEnd = addDays(gStart, 6);
  g.status = 'completed';
  g.completedAt = `${gEnd}T20:00:00.000Z`;
  userChallenges.push(g);
  addSteps(g, Array.from({ length: 7 }, (_, i) => addDays(gStart, i)));
  ledger.push({ id: uuid(), amount: g.xpBonus, sourceType: 'challenge_bonus', sourceKey: challengeBonusKey(g.id, 1), createdAt: g.completedAt, date: gEnd });

  return { habits, completions, userChallenges, challengeCompletions, ledger };
}
