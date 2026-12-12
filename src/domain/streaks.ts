import { addDays, compareKeys } from './dates';
import type { DateKey } from './types';

/**
 * Une journée "active" = au moins une habitude ou une étape de défi validée.
 * La série du jour n'est jamais considérée comme rompue tant que la journée n'est pas finie.
 */
export function currentStreak(activeDays: Set<DateKey>, today: DateKey): number {
  let cursor = activeDays.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (activeDays.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function bestStreak(activeDays: Set<DateKey>): number {
  const sorted = [...activeDays].sort(compareKeys);
  let best = 0;
  let run = 0;
  let prev: DateKey | null = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Séries successives (pour le graphique d'évolution). */
export function streakSeries(activeDays: Set<DateKey>, from: DateKey, to: DateKey): { date: DateKey; value: number }[] {
  const out: { date: DateKey; value: number }[] = [];
  let run = 0;
  // amorce : série en cours avant `from`
  let c = addDays(from, -1);
  while (activeDays.has(c)) {
    run++;
    c = addDays(c, -1);
  }
  for (let d = from; compareKeys(d, to) <= 0; d = addDays(d, 1)) {
    run = activeDays.has(d) ? run + 1 : 0;
    out.push({ date: d, value: run });
  }
  return out;
}
