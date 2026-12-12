import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useAppStore } from '@/store/useAppStore';

const enabled = () => Platform.OS !== 'web' && useAppStore.getState().preferences.haptics;

export const haptics = {
  light: () => { if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); },
  medium: () => { if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); },
  success: () => { if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); },
  selection: () => { if (enabled()) Haptics.selectionAsync().catch(() => {}); },
  warning: () => { if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); },
};
