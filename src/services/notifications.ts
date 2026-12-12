import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { PlannedReminder } from './notifications.plan';

export { messageForHabit, planReminders, type PlannedReminder } from './notifications.plan';

/**
 * Rappels locaux. Ton : doux et fraternel, jamais culpabilisant.
 * Toutes les planifications sont recalculées à chaque changement (idempotent).
 */
export const notificationsSupported = Platform.OS !== 'web';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  if (!notificationsSupported) return 'unsupported';
  const s = await Notifications.getPermissionsAsync();
  return s.granted ? 'granted' : s.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  const s = await Notifications.requestPermissionsAsync();
  return s.granted;
}

let lastSignature = '';

export async function syncScheduledReminders(planned: PlannedReminder[]): Promise<void> {
  if (!notificationsSupported) return;
  const signature = JSON.stringify(planned);
  if (signature === lastSignature) return;
  lastSignature = signature;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!planned.length) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    if (Platform.OS === 'android') {
      // AndroidImportance est réexporté via `export *` : le plugin import/namespace ne le suit pas (TypeScript le valide).
      // eslint-disable-next-line import/namespace
      await Notifications.setNotificationChannelAsync('reminders', { name: 'Rappels', importance: Notifications.AndroidImportance.DEFAULT });
    }
    for (const r of planned) {
      const content = { title: r.title, body: r.body, data: { id: r.id } };
      if (!r.weekdays) {
        await Notifications.scheduleNotificationAsync({ content, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId: 'reminders' } });
      } else {
        for (const weekday of r.weekdays) {
          await Notifications.scheduleNotificationAsync({ content, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: r.hour, minute: r.minute, channelId: 'reminders' } });
        }
      }
    }
  } catch (e) {
    lastSignature = '';
    console.warn('[notifications]', e);
  }
}
