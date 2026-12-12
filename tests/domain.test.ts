import { describe, expect, it } from 'vitest';
import { challengeProgress } from '@/domain/challenges';
import { addDays, diffDays, monthMatrix, startOfWeek, toDateKey } from '@/domain/dates';
import { bestStreak, currentStreak } from '@/domain/streaks';
import { levelForXp, levelProgress, thresholdForLevel } from '@/domain/xp';
import { dayStats, weeklyReview, intensity } from '@/domain/stats';
import { earnedBadgeIds } from '@/domain/badges';
import { enqueue } from '@/sync/types';
import { planReminders } from '@/services/notifications.plan';
import { buildDemoData } from '@/data/demo';
import { totalXp, netBySource } from '@/domain/xp';
import { challenge, empty, habit } from './helpers';

describe('dates et fuseaux', () => {
  it('arithmétique de jours stable autour des changements d’heure', () => {
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30'); // passage à l’heure d’été (Europe)
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26'); // retour à l’heure d’hiver
    expect(diffDays('2026-03-01', '2026-04-01')).toBe(31);
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
  });
  it('clé du jour = date locale, pas UTC', () => {
    expect(toDateKey(new Date(2026, 11, 12, 23, 59))).toBe('2026-12-12');
    expect(toDateKey(new Date(2026, 11, 13, 0, 1))).toBe('2026-12-13');
  });
  it('semaine et matrice mensuelle', () => {
    expect(startOfWeek('2026-12-12', 1)).toBe('2026-12-07');
    expect(startOfWeek('2026-12-12', 0)).toBe('2026-12-06');
    const m = monthMatrix(2026, 11, 1);
    expect(m[0][1]).toBe('2026-12-01'); // 1er décembre 2026 = mardi
  });
});

describe('séries', () => {
  const days = new Set(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
  it('la série du jour n’est pas rompue tant que la journée n’est pas finie', () => {
    expect(currentStreak(days, '2026-12-12')).toBe(4);
    expect(currentStreak(new Set([...days, '2026-12-12']), '2026-12-12')).toBe(5);
    expect(currentStreak(days, '2026-12-13')).toBe(0);
  });
  it('meilleure série', () => {
    expect(bestStreak(new Set(['2026-01-01', '2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07']))).toBe(3);
  });
});

describe('niveaux', () => {
  it('courbe croissante et cohérente', () => {
    expect(thresholdForLevel(1)).toBe(0);
    expect(thresholdForLevel(2)).toBe(250);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(249)).toBe(1);
    expect(levelForXp(250)).toBe(2);
    expect(levelForXp(4500)).toBe(7);
    const p = levelProgress(300);
    expect(p.level).toBe(2);
    expect(p.ratio).toBeCloseTo(50 / 450);
  });
});

describe('progression d’un défi', () => {
  it('jour courant, restants, fin estimée', () => {
    const uc = challenge({ targetSteps: 5 });
    const p = challengeProgress(uc, [{ id: 'x', userChallengeId: 'c1', attempt: 1, completionDate: '2026-12-10', completedAt: '', xpAwarded: 10 }], '2026-12-12');
    expect(p.completed).toBe(1);
    expect(p.stepNumber).toBe(2);
    expect(p.remaining).toBe(4);
    expect(p.estimatedEnd).toBe('2026-12-15');
  });
  it('les validations d’une tentative précédente ne comptent plus', () => {
    const uc = challenge({ attempt: 2 });
    const p = challengeProgress(uc, [{ id: 'x', userChallengeId: 'c1', attempt: 1, completionDate: '2026-12-10', completedAt: '', xpAwarded: 10 }], '2026-12-12');
    expect(p.completed).toBe(0);
  });
});

describe('statistiques', () => {
  it('ne crée aucune donnée avant le début d’une habitude', () => {
    const d = { ...empty({ habits: [habit({ startDate: '2026-12-10' })] }), weekStartsOn: 1 as const };
    const s = dayStats(d, '2026-12-08', '2026-12-12');
    expect(s.map((x) => x.due)).toEqual([0, 0, 1, 1, 1]);
    expect(intensity(s[0])).toBe(0);
  });
  it('bilan hebdomadaire bienveillant', () => {
    const d = { ...empty({ habits: [habit()] }), weekStartsOn: 1 as const };
    const r = weeklyReview(d, '2026-12-12');
    expect(r.done).toBe(0);
    expect(r.message).toMatch(/reprendre/);
  });
});

describe('badges', () => {
  it('premier pas débloqué par une prière', () => {
    const h = habit();
    expect(earnedBadgeIds({ habits: [h], completions: [], challengeCompletions: [], userChallenges: [] })).toEqual([]);
    const ids = earnedBadgeIds({ habits: [h], completions: [{ id: 'a', habitId: 'h1', occurrenceDate: '2026-12-12', occurrenceIndex: 0, completedAt: '', xpAwarded: 15 }], challengeCompletions: [], userChallenges: [] });
    expect(ids).toContain('first_prayer');
  });
});

describe('file de synchronisation', () => {
  it('cocher puis décocher hors ligne n’envoie rien', () => {
    const c = { id: 'a', habitId: 'h1', occurrenceDate: '2026-12-12', occurrenceIndex: 0, completedAt: '', xpAwarded: 15 };
    let q = enqueue([], { id: '1', op: { kind: 'complete_habit', completion: c }, createdAt: '', attempts: 0 });
    q = enqueue(q, { id: '2', op: { kind: 'uncomplete_habit', habitId: 'h1', date: '2026-12-12', index: 0 }, createdAt: '', attempts: 0 });
    expect(q).toHaveLength(0);
  });
  it('les upserts d’une même entité se remplacent', () => {
    const h = habit();
    let q = enqueue([], { id: '1', op: { kind: 'upsert_habit', habit: h }, createdAt: '', attempts: 0 });
    q = enqueue(q, { id: '2', op: { kind: 'upsert_habit', habit: { ...h, title: 'X' } }, createdAt: '', attempts: 0 });
    expect(q).toHaveLength(1);
    expect(q[0].id).toBe('2');
  });
});

describe('rappels', () => {
  it('respecte les préférences et les jours', () => {
    const prefs = { theme: 'light', language: 'fr', liturgicalRegion: 'fr', notificationsEnabled: true, eveningReminderEnabled: true, eveningReminderTime: '21:00', challengeRemindersEnabled: true, haptics: true, weekStartsOn: 1 } as const;
    const hs = [habit({ reminderEnabled: true, reminderTime: '07:30', templateId: 'morning_prayer' }), habit({ id: 'h2', reminderEnabled: true, reminderTime: '10:00', frequency: { kind: 'weekly', day: 0 } })];
    const r = planReminders(hs, [], { ...prefs });
    expect(r).toHaveLength(3);
    expect(r[0].body).toBe('C’est le moment de ta prière du matin.');
    expect(r[1].weekdays).toEqual([1]);
    expect(planReminders(hs, [], { ...prefs, notificationsEnabled: false })).toHaveLength(0);
    // aucun message culpabilisant
    for (const x of r) expect(x.body).not.toMatch(/échou|déçu|honte|rat[ée]/i);
  });
});

describe('données de démonstration', () => {
  it('cohérentes : grand livre = somme des validations, aucune source créditée deux fois', () => {
    const d = buildDemoData(new Date(2026, 11, 12, 10));
    const expected = d.completions.reduce((s, c) => s + c.xpAwarded, 0) + d.challengeCompletions.reduce((s, c) => s + c.xpAwarded, 0) + d.userChallenges.filter((u) => u.status === 'completed').reduce((s, u) => s + u.xpBonus, 0);
    expect(totalXp(d.ledger)).toBe(expected);
    for (const v of netBySource(d.ledger).values()) expect(v).toBeGreaterThan(0);
    expect(d.habits.filter((h) => h.isActive)).toHaveLength(6);
    expect(d.userChallenges).toHaveLength(3);
    expect(levelForXp(totalXp(d.ledger))).toBeGreaterThanOrEqual(3);
  });
});
