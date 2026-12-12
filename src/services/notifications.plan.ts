import { isValidTime, parseTime } from '@/domain/dates';
import type { Habit, Preferences, UserChallenge } from '@/domain/types';

/** Planification pure des rappels (testable sans module natif). */
const HABIT_MESSAGES: Record<string, string> = {
  morning_prayer: 'C’est le moment de ta prière du matin.',
  noon_prayer: 'Une pause pour Dieu au milieu de ta journée ?',
  evening_prayer: 'Prends quelques instants pour Dieu avant de terminer ta journée.',
  bible_reading: 'N’oublie pas ton passage de la Bible aujourd’hui.',
  gospel: 'N’oublie pas ton passage de l’Évangile aujourd’hui.',
  angelus: 'L’heure de l’Angélus.',
  examen: 'Un instant pour relire ta journée sous le regard de Dieu.',
};

export function messageForHabit(h: Habit): string {
  return (h.templateId && HABIT_MESSAGES[h.templateId]) || `Un petit pas pour aujourd’hui : ${h.title.toLowerCase()}.`;
}

export interface PlannedReminder {
  id: string;
  title: string;
  body: string;
  hour: number;
  minute: number;
  weekdays: number[] | null; // null = tous les jours ; sinon 1 = dimanche (format expo)
}

/** Calcule les rappels à planifier (fonction pure, testable). */
export function planReminders(habits: Habit[], challenges: UserChallenge[], prefs: Preferences): PlannedReminder[] {
  if (!prefs.notificationsEnabled) return [];
  const out: PlannedReminder[] = [];
  for (const h of habits) {
    if (!h.isActive || h.archivedOn || !h.reminderEnabled || !h.reminderTime || !isValidTime(h.reminderTime)) continue;
    const { hour, minute } = parseTime(h.reminderTime);
    const f = h.frequency;
    const weekdays = f.kind === 'weekdays' ? f.days.map((d) => d + 1) : f.kind === 'weekly' ? [f.day + 1] : null;
    out.push({ id: `habit-${h.id}`, title: 'HABITUS', body: messageForHabit(h), hour, minute, weekdays });
  }
  if (prefs.challengeRemindersEnabled) {
    for (const c of challenges) {
      if (c.status !== 'active' || !c.reminderTime || !isValidTime(c.reminderTime)) continue;
      const { hour, minute } = parseTime(c.reminderTime);
      out.push({ id: `challenge-${c.id}`, title: c.title, body: `Ton défi « ${c.title} » t’attend.`, hour, minute, weekdays: c.schedule.kind === 'weekdays' ? c.schedule.days.map((d) => d + 1) : null });
    }
  }
  if (prefs.eveningReminderEnabled && isValidTime(prefs.eveningReminderTime)) {
    const { hour, minute } = parseTime(prefs.eveningReminderTime);
    out.push({ id: 'evening', title: 'HABITUS', body: 'Prends quelques instants pour Dieu avant de terminer ta journée.', hour, minute, weekdays: null });
  }
  return out;
}

