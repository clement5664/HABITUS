import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, compareKeys } from '@/domain/dates';
import type { DailyReadings } from '@/domain/readings';
import type { DateKey } from '@/domain/types';
import { persistStorage } from './storage';

/** Nombre de jours de lectures gardés sur l'appareil (consultation hors ligne). */
const KEEP_DAYS = 10;

interface ReadingsState {
  /** Lectures téléchargées, par `${zone}:${date}` */
  cache: Record<string, DailyReadings>;
  /** Parole retenue par l'utilisateur pour un jour donné (clé de lecture) */
  chosen: Record<DateKey, string>;
  put: (zone: string, data: DailyReadings) => void;
  choose: (date: DateKey, readingKey: string | null) => void;
  prune: (today: DateKey) => void;
  clear: () => void;
}

export const cacheKey = (zone: string, date: DateKey) => `${zone}:${date}`;

export const useReadingsStore = create<ReadingsState>()(
  persist(
    (set) => ({
      cache: {},
      chosen: {},
      put: (zone, data) => set((s) => ({ cache: { ...s.cache, [cacheKey(zone, data.date)]: data } })),
      choose: (date, readingKey) => set((s) => {
        const chosen = { ...s.chosen };
        if (readingKey) chosen[date] = readingKey; else delete chosen[date];
        return { chosen };
      }),
      prune: (today) => set((s) => {
        const min = addDays(today, -KEEP_DAYS);
        const max = addDays(today, KEEP_DAYS);
        const keep = (d: DateKey) => compareKeys(d, min) >= 0 && compareKeys(d, max) <= 0;
        const cache = Object.fromEntries(Object.entries(s.cache).filter(([, v]) => keep(v.date)));
        const chosen = Object.fromEntries(Object.entries(s.chosen).filter(([d]) => compareKeys(d, addDays(today, -60)) >= 0));
        return { cache, chosen };
      }),
      clear: () => set({ cache: {}, chosen: {} }),
    }),
    { name: 'habitus-readings', version: 1, storage: persistStorage },
  ),
);
