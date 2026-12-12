/**
 * Modèle de domaine HABITUS.
 * Toutes les dates "métier" sont des clés locales YYYY-MM-DD (DateKey) calculées dans
 * le fuseau horaire de l'appareil : une validation appartient au jour vécu par l'utilisateur.
 */
export type DateKey = string; // YYYY-MM-DD
export type ISODateTime = string;

export type HabitCategory =
  | 'prayer'
  | 'bible'
  | 'sacraments'
  | 'charity'
  | 'spirituality'
  | 'discipline'
  | 'community';

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = dimanche (Date#getDay)

export type HabitFrequency =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: Weekday[] }
  | { kind: 'times_per_week'; times: number }
  | { kind: 'weekly'; day: Weekday }
  | { kind: 'every_n_days'; interval: number };

export interface Habit {
  id: string;
  title: string;
  description?: string;
  category: HabitCategory;
  icon: IconName;
  frequency: HabitFrequency;
  /** Nombre d'occurrences par jour concerné (ex. 3 dizaines). */
  timesPerDay: number;
  reminderTime?: string; // HH:mm
  reminderEnabled: boolean;
  xpReward: number;
  startDate: DateKey;
  goal?: string;
  /** Modèle d’origine (ex. "rosary") : sert aux badges et aux défis liés. */
  templateId?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  /** Supprimée (soft delete) : conserve l'historique et les statistiques. */
  archivedOn?: DateKey;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  occurrenceDate: DateKey;
  occurrenceIndex: number;
  completedAt: ISODateTime;
  xpAwarded: number;
}

export type ChallengeCategory = 'prayer' | 'bible' | 'spiritual' | 'liturgical';
export type Difficulty = 'easy' | 'medium' | 'hard';

export type LiturgicalWindowId =
  | 'advent'
  | 'lent'
  | 'holy_week'
  | 'rosary_month'
  | 'novena_immaculate'
  | 'novena_pentecost';

export interface ChallengeTemplate {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: ChallengeCategory;
  durationDays: number;
  difficulty: Difficulty;
  xpPerDay: number;
  xpBonus: number;
  image: ImageKey;
  icon: IconName;
  /** Étapes indicatives (aperçu du déroulement). */
  steps: string[];
  /** Si défini, le défi n'est proposé que pendant cette période liturgique. */
  liturgicalWindow?: LiturgicalWindowId;
  linkedHabitTemplate?: string;
}

export type ChallengeStatus = 'active' | 'paused' | 'completed' | 'abandoned';

export type ChallengeSchedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: Weekday[] };

export interface UserChallenge {
  id: string;
  templateId?: string; // absent pour un défi personnel
  title: string;
  description?: string;
  category: ChallengeCategory;
  image: ImageKey;
  icon: IconName;
  /** Nombre d'étapes à valider ; null = sans durée fixe. */
  targetSteps: number | null;
  schedule: ChallengeSchedule;
  dailyGoal?: string;
  linkedHabitId?: string;
  reminderTime?: string;
  xpPerStep: number;
  xpBonus: number;
  startDate: DateKey;
  status: ChallengeStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  completedAt?: ISODateTime;
  /** Incrémenté à chaque "recommencer" : isole les validations de chaque tentative. */
  attempt: number;
  steps?: string[];
}

export interface ChallengeCompletion {
  id: string;
  userChallengeId: string;
  attempt: number;
  completionDate: DateKey;
  completedAt: ISODateTime;
  xpAwarded: number;
}

export type XpSourceType =
  | 'habit_completion'
  | 'habit_reversal'
  | 'challenge_step'
  | 'challenge_step_reversal'
  | 'challenge_bonus';

export interface XpTransaction {
  id: string;
  amount: number;
  sourceType: XpSourceType;
  /** Clé idempotente : une même source ne peut créditer qu'une fois tant qu'elle n'est pas annulée. */
  sourceKey: string;
  createdAt: ISODateTime;
  date: DateKey;
}

export interface UserBadge {
  badgeId: string;
  unlockedAt: ISODateTime;
}

export interface JournalEntry {
  id: string;
  entryDate: DateKey;
  content: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type Intention =
  | 'pray_regularly'
  | 'read_bible'
  | 'discover_rosary'
  | 'relationship_god'
  | 'charity'
  | 'sacraments';

export type LiturgicalRegion = 'universal' | 'fr' | 'be' | 'ch' | 'ca' | 'us';

export interface Preferences {
  theme: 'system' | 'light' | 'dark';
  language: 'fr';
  liturgicalRegion: LiturgicalRegion;
  notificationsEnabled: boolean;
  eveningReminderEnabled: boolean;
  eveningReminderTime: string;
  challengeRemindersEnabled: boolean;
  haptics: boolean;
  weekStartsOn: 1 | 0;
}

export interface Profile {
  firstName: string;
  avatarEmoji?: string;
  intentions: Intention[];
  createdAt: ISODateTime;
}

export type ImageKey =
  | 'mist-forest'
  | 'forest-light'
  | 'bible-coffee'
  | 'bridge-path'
  | 'poppies'
  | 'sunrise-field'
  | 'forest-lake'
  | 'bible-hand'
  | 'above-clouds'
  | 'pier'
  | 'night-stars';

export type IconName =
  | 'sunrise'
  | 'sun'
  | 'moon'
  | 'book-open'
  | 'heart'
  | 'flame'
  | 'church'
  | 'hand-heart'
  | 'sparkles'
  | 'leaf'
  | 'feather'
  | 'bell'
  | 'circle-dot'
  | 'hourglass'
  | 'users'
  | 'smile'
  | 'cross'
  | 'star'
  | 'droplet'
  | 'mountain'
  | 'compass'
  | 'pen-line'
  | 'shield'
  | 'clock';
