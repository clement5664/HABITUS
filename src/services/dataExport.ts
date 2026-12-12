import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { todayKey } from '@/domain/dates';
import { useAppStore } from '@/store/useAppStore';

/** Export RGPD : toutes les données personnelles, dans un format lisible (JSON). */
export function buildExport() {
  const s = useAppStore.getState();
  return {
    app: 'HABITUS',
    format: 1,
    exportedAt: new Date().toISOString(),
    mode: s.mode,
    profile: s.profile,
    preferences: s.preferences,
    habits: s.habits,
    habitCompletions: s.completions,
    userChallenges: s.userChallenges,
    challengeCompletions: s.challengeCompletions,
    xpTransactions: s.ledger,
    badges: s.badges,
    journal: s.journal,
  };
}

export async function exportData(): Promise<'shared' | 'downloaded'> {
  const json = JSON.stringify(buildExport(), null, 2);
  const name = `habitus-export-${todayKey()}.json`;
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'downloaded';
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Exporter mes données HABITUS' });
  }
  return 'shared';
}
