import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { addDays } from '@/domain/dates';
import { pickDailyQuote, zoneForRegion, type DailyQuote, type DailyReadings } from '@/domain/readings';
import type { DateKey } from '@/domain/types';
import { fetchDailyReadings } from '@/services/readingsApi';
import { useAppStore } from '@/store/useAppStore';
import { cacheKey, useReadingsStore } from '@/store/useReadingsStore';

/** Lectures d'un jour : depuis l'appareil si déjà téléchargées, sinon depuis AELF (puis gardées hors ligne). */
export function useDailyReadings(date: DateKey) {
  const region = useAppStore((s) => s.preferences.liturgicalRegion);
  const zone = zoneForRegion(region);
  const cached = useReadingsStore((s) => s.cache[cacheKey(zone, date)]);
  const put = useReadingsStore((s) => s.put);

  const query = useQuery<DailyReadings>({
    queryKey: ['readings', zone, date],
    queryFn: async () => {
      const data = await fetchDailyReadings(date, zone);
      put(zone, data);
      return data;
    },
    enabled: !cached,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    retry: 1,
  });

  const data = cached ?? query.data;
  return { data, isLoading: !data && query.isLoading, error: data ? null : query.error, refetch: query.refetch, zone };
}

/** Parole du jour (choix de l'utilisateur ou citation-titre de l'Évangile). */
export function useDailyQuote(date: DateKey): { quote: DailyQuote | null; readings: DailyReadings | undefined; isLoading: boolean; error: unknown } {
  const { data, isLoading, error } = useDailyReadings(date);
  const chosen = useReadingsStore((s) => s.chosen[date]);
  const quote = useMemo(() => (data ? pickDailyQuote(data, chosen) : null), [data, chosen]);
  return { quote, readings: data, isLoading, error };
}

/** Prépare les lectures du lendemain et fait le ménage dans le cache (appelé depuis l'accueil). */
export function useReadingsHousekeeping(today: DateKey) {
  const prune = useReadingsStore((s) => s.prune);
  useEffect(() => { prune(today); }, [today, prune]);
  useDailyReadings(addDays(today, 1));
}
