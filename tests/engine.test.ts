import { describe, expect, it } from 'vitest';
import { RuleError, toggleHabit, undoChallengeStep, validateChallengeStep } from '@/domain/engine';
import { netBySource, totalXp } from '@/domain/xp';
import { challenge, empty, habit, NOW } from './helpers';

describe('validation des habitudes et XP', () => {
  it('attribue les XP une seule fois par occurrence', () => {
    const d0 = empty({ habits: [habit()] });
    const r1 = toggleHabit(d0, 'h1', '2026-12-12', 0, { now: NOW });
    expect(r1.completed).toBe(true);
    expect(r1.xpDelta).toBe(15);
    expect(totalXp(r1.data.ledger)).toBe(15);
    expect(r1.data.completions).toHaveLength(1);
  });

  it('décocher annule exactement les XP, recocher ne double pas', () => {
    let d = empty({ habits: [habit()] });
    d = toggleHabit(d, 'h1', '2026-12-12', 0, { now: NOW }).data;
    const off = toggleHabit(d, 'h1', '2026-12-12', 0, { now: NOW });
    expect(off.completed).toBe(false);
    expect(totalXp(off.data.ledger)).toBe(0);
    expect(off.data.completions).toHaveLength(0);
    let x = off.data;
    for (let i = 0; i < 10; i++) x = toggleHabit(x, 'h1', '2026-12-12', 0, { now: NOW }).data;
    // 10 bascules supplémentaires depuis "décoché" → état final décoché, 0 XP
    expect(totalXp(x.ledger)).toBe(0);
    x = toggleHabit(x, 'h1', '2026-12-12', 0, { now: NOW }).data;
    expect(totalXp(x.ledger)).toBe(15);
    expect([...netBySource(x.ledger).values()].every((v) => v === 0 || v === 15)).toBe(true);
    expect(x.ledger.length).toBeGreaterThan(2); // historique conservé
  });

  it('refuse les dates futures et trop anciennes, accepte la veille', () => {
    const d = empty({ habits: [habit()] });
    expect(() => toggleHabit(d, 'h1', '2026-12-13', 0, { now: NOW })).toThrow(RuleError);
    expect(() => toggleHabit(d, 'h1', '2026-12-10', 0, { now: NOW })).toThrow(RuleError);
    expect(toggleHabit(d, 'h1', '2026-12-11', 0, { now: NOW }).completed).toBe(true);
  });

  it('refuse une habitude non prévue ce jour-là', () => {
    const d = empty({ habits: [habit({ frequency: { kind: 'weekly', day: 0 } })] }); // dimanche
    expect(() => toggleHabit(d, 'h1', '2026-12-12', 0, { now: NOW })).toThrow(/not_scheduled/);
  });

  it('gère plusieurs occurrences par jour et refuse les index hors limites', () => {
    let d = empty({ habits: [habit({ timesPerDay: 3, xpReward: 10 })] });
    for (const i of [0, 1, 2]) d = toggleHabit(d, 'h1', '2026-12-12', i, { now: NOW }).data;
    expect(totalXp(d.ledger)).toBe(30);
    expect(() => toggleHabit(d, 'h1', '2026-12-12', 3, { now: NOW })).toThrow();
  });

  it('plusieurs fois par semaine : disparaît une fois l’objectif atteint', () => {
    let d = empty({ habits: [habit({ frequency: { kind: 'times_per_week', times: 2 } })] });
    d = toggleHabit(d, 'h1', '2026-12-11', 0, { now: NOW }).data; // vendredi
    d = toggleHabit(d, 'h1', '2026-12-12', 0, { now: NOW }).data; // samedi
    expect(d.completions).toHaveLength(2);
    // dimanche suivant : objectif atteint pour la semaine (lun→dim)
    const sunday = new Date(2026, 11, 13, 9);
    expect(() => toggleHabit(d, 'h1', '2026-12-13', 0, { now: sunday })).toThrow(/not_scheduled/);
  });
});

describe('défis', () => {
  const d0 = () => empty({ userChallenges: [challenge()] });

  it('une étape par jour, sans double validation', () => {
    const r = validateChallengeStep(d0(), 'c1', '2026-12-12', NOW);
    expect(r.xpDelta).toBe(10);
    expect(() => validateChallengeStep(r.data, 'c1', '2026-12-12', NOW)).toThrow(/already_done/);
  });

  it('bonus de fin versé une seule fois et défi verrouillé', () => {
    let d = d0();
    d = validateChallengeStep(d, 'c1', '2026-12-10', new Date(2026, 11, 10, 9)).data;
    d = validateChallengeStep(d, 'c1', '2026-12-11', new Date(2026, 11, 11, 9)).data;
    const last = validateChallengeStep(d, 'c1', '2026-12-12', NOW);
    expect(last.finished).toBe(true);
    expect(last.xpDelta).toBe(60);
    expect(totalXp(last.data.ledger)).toBe(80);
    expect(last.data.userChallenges[0].status).toBe('completed');
    expect(() => undoChallengeStep(last.data, 'c1', '2026-12-12', NOW)).toThrow(/challenge_locked/);
    expect(last.data.ledger.filter((t) => t.sourceType === 'challenge_bonus')).toHaveLength(1);
  });

  it('un jour manqué ne fait rien perdre', () => {
    let d = d0();
    d = validateChallengeStep(d, 'c1', '2026-12-10', new Date(2026, 11, 10, 9)).data;
    // 11 décembre manqué
    const r = validateChallengeStep(d, 'c1', '2026-12-12', NOW);
    expect(r.data.challengeCompletions).toHaveLength(2);
    expect(r.finished).toBe(false);
  });

  it('pause : aucune validation possible', () => {
    const d = empty({ userChallenges: [challenge({ status: 'paused' })] });
    expect(() => validateChallengeStep(d, 'c1', '2026-12-12', NOW)).toThrow(/challenge_locked/);
  });

  it('annuler l’étape du jour retire les XP', () => {
    const r = validateChallengeStep(d0(), 'c1', '2026-12-12', NOW);
    const u = undoChallengeStep(r.data, 'c1', '2026-12-12', NOW);
    expect(totalXp(u.data.ledger)).toBe(0);
    expect(u.data.challengeCompletions).toHaveLength(0);
  });

  it('calendrier hebdomadaire : uniquement les jours prévus', () => {
    const d = empty({ userChallenges: [challenge({ schedule: { kind: 'weekdays', days: [0] } })] });
    expect(() => validateChallengeStep(d, 'c1', '2026-12-12', NOW)).toThrow(/not_scheduled/);
  });
});
