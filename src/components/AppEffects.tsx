import { useEffect } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as Linking from 'expo-linking';
import { useShallow } from 'zustand/react/shallow';
import { planReminders, syncScheduledReminders } from '@/services/notifications';
import { useAppStore } from '@/store/useAppStore';
import { getSupabase } from '@/sync/supabase';
import { flushOutbox, pullFromServer } from '@/sync/syncEngine';
import { useNetwork } from '@/store/useNetwork';

/** Effets globaux : rappels, réseau, synchronisation, session. */
export function AppEffects() {
  const { habits, userChallenges, preferences, outboxLen, mode } = useAppStore(
    useShallow((s) => ({ habits: s.habits, userChallenges: s.userChallenges, preferences: s.preferences, outboxLen: s.outbox.length, mode: s.mode })),
  );

  // Rappels locaux recalculés à chaque changement pertinent
  useEffect(() => {
    syncScheduledReminders(planReminders(habits, userChallenges, preferences));
  }, [habits, userChallenges, preferences]);

  // Suivi du réseau
  useEffect(() => {
    const unsub = NetInfo.addEventListener((s) => {
      const online = s.isConnected !== false && s.isInternetReachable !== false;
      const was = useNetwork.getState().online;
      useNetwork.setState({ online });
      if (online && !was) flushOutbox().catch(() => {});
    });
    return unsub;
  }, []);

  // Synchronisation : à chaque nouvelle action, au retour au premier plan, et périodiquement
  useEffect(() => {
    if (mode !== 'account' || !outboxLen || !useNetwork.getState().online) return;
    const t = setTimeout(() => flushOutbox().catch(() => {}), 800);
    return () => clearTimeout(t);
  }, [outboxLen, mode]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') flushOutbox().catch(() => {});
    });
    const i = setInterval(() => flushOutbox().catch(() => {}), 60_000);
    return () => { sub.remove(); clearInterval(i); };
  }, []);

  // Session Supabase : déconnexion distante → retour en mode local (les données restent sur l'appareil)
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && useAppStore.getState().mode === 'account') useAppStore.getState().setMode('local');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Lien magique : habitus://auth#access_token=…&refresh_token=…
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const handle = async (url: string | null) => {
      if (!url || !url.includes('access_token')) return;
      const params = new URLSearchParams(url.split('#')[1] ?? url.split('?')[1] ?? '');
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (!access_token || !refresh_token) return;
      const { error } = await sb.auth.setSession({ access_token, refresh_token });
      if (error) return;
      useAppStore.getState().setMode('account');
      await pullFromServer().catch(() => {});
      useAppStore.setState({ onboarded: true });
    };
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, []);

  return null;
}
