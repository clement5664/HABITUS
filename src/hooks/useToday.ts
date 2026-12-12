import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { todayKey } from '@/domain/dates';

/** Clé du jour local, mise à jour à minuit, au retour au premier plan et si le fuseau change. */
export function useToday(): string {
  const [today, setToday] = useState(todayKey());
  useEffect(() => {
    const refresh = () => setToday((prev) => (prev === todayKey() ? prev : todayKey()));
    const now = new Date();
    const msToMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1).getTime() - now.getTime();
    const t = setTimeout(refresh, msToMidnight);
    const i = setInterval(refresh, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => { clearTimeout(t); clearInterval(i); sub.remove(); };
  }, [today]);
  return today;
}
