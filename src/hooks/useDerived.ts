import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { occurrencesOn } from '@/domain/schedule';
import { overview, type StatsInput } from '@/domain/stats';
import type { DateKey, Habit } from '@/domain/types';
import { levelProgress, totalXp } from '@/domain/xp';
import { useAppStore } from '@/store/useAppStore';

export function useStatsInput(): StatsInput {
  const s = useAppStore(
    useShallow((st) => ({
      habits: st.habits,
      completions: st.completions,
      challengeCompletions: st.challengeCompletions,
      userChallenges: st.userChallenges,
      ledger: st.ledger,
      weekStartsOn: st.preferences.weekStartsOn,
    })),
  );
  return s;
}

export function useXp() {
  const ledger = useAppStore((s) => s.ledger);
  return useMemo(() => {
    const xp = totalXp(ledger);
    return levelProgress(xp);
  }, [ledger]);
}

export function useOverview(today: DateKey) {
  const input = useStatsInput();
  return useMemo(() => overview(input, today), [input, today]);
}

export interface TodayItem {
  habit: Habit;
  index: number;
  occurrences: number;
  done: boolean;
}

/** Occurrences prévues aujourd'hui, triées selon l'ordre choisi par l'utilisateur. */
export function useTodayPlan(today: DateKey) {
  const { habits, completions, weekStartsOn } = useAppStore(
    useShallow((s) => ({ habits: s.habits, completions: s.completions, weekStartsOn: s.preferences.weekStartsOn })),
  );
  return useMemo(() => {
    const items: TodayItem[] = [];
    const sorted = [...habits].sort((a, b) => a.sortOrder - b.sortOrder);
    for (const h of sorted) {
      const occ = occurrencesOn(h, today, completions, weekStartsOn);
      for (let i = 0; i < occ; i++) {
        items.push({ habit: h, index: i, occurrences: occ, done: completions.some((c) => c.habitId === h.id && c.occurrenceDate === today && c.occurrenceIndex === i) });
      }
    }
    const done = items.filter((i) => i.done).length;
    return { items, done, total: items.length, ratio: items.length ? done / items.length : 0 };
  }, [habits, completions, today, weekStartsOn]);
}
