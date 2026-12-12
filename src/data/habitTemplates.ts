import type { HabitCategory, HabitFrequency, IconName } from '@/domain/types';

export interface HabitTemplate {
  id: string;
  title: string;
  description?: string;
  category: HabitCategory;
  icon: IconName;
  xp: number;
  reminderTime?: string;
  frequency?: HabitFrequency;
}

export const HABIT_TEMPLATES: HabitTemplate[] = [
  // Prière
  { id: 'morning_prayer', title: 'Prière du matin', description: 'Offrir sa journée à Dieu', category: 'prayer', icon: 'sunrise', xp: 15, reminderTime: '07:30' },
  { id: 'noon_prayer', title: 'Prière du midi', description: 'Une pause au cœur de la journée', category: 'prayer', icon: 'sun', xp: 10, reminderTime: '12:30' },
  { id: 'evening_prayer', title: 'Prière du soir', description: 'Relire sa journée et rendre grâce', category: 'prayer', icon: 'moon', xp: 15, reminderTime: '21:30' },
  { id: 'rosary', title: 'Chapelet', description: 'Méditer les mystères avec Marie', category: 'prayer', icon: 'circle-dot', xp: 20 },
  { id: 'angelus', title: 'Angélus', description: 'Matin, midi et soir', category: 'prayer', icon: 'bell', xp: 10, reminderTime: '12:00' },
  { id: 'adoration', title: 'Adoration', description: 'Un temps devant le Saint-Sacrement', category: 'prayer', icon: 'sparkles', xp: 20, frequency: { kind: 'weekly', day: 4 } },
  { id: 'spontaneous_prayer', title: 'Prière spontanée', description: 'Parler à Dieu avec ses mots', category: 'prayer', icon: 'feather', xp: 10 },
  { id: 'think_of_god', title: 'Penser à Dieu dans la journée', description: 'Un instant de présence, où que tu sois', category: 'spirituality', icon: 'heart', xp: 10 },
  // Bible
  { id: 'bible_reading', title: 'Lecture de la Bible', description: 'Lire et méditer un passage', category: 'bible', icon: 'book-open', xp: 15 },
  { id: 'gospel', title: 'Lire l’Évangile du jour', category: 'bible', icon: 'book-open', xp: 15 },
  { id: 'bible_chapter', title: 'Lire un chapitre', category: 'bible', icon: 'book-open', xp: 15 },
  { id: 'bible_10min', title: 'Lire la Bible 10 minutes', category: 'bible', icon: 'clock', xp: 15 },
  { id: 'memorize_verse', title: 'Mémoriser un verset', category: 'bible', icon: 'pen-line', xp: 10, frequency: { kind: 'times_per_week', times: 3 } },
  // Sacrements
  { id: 'mass_sunday', title: 'Participer à la messe', description: 'Le dimanche, jour du Seigneur', category: 'sacraments', icon: 'church', xp: 25, frequency: { kind: 'weekly', day: 0 } },
  { id: 'confession', title: 'Se confesser', description: 'Recevoir le pardon de Dieu', category: 'sacraments', icon: 'droplet', xp: 25, frequency: { kind: 'every_n_days', interval: 30 } },
  { id: 'examen', title: 'Examen de conscience', description: 'Relire sa journée sous le regard de Dieu', category: 'sacraments', icon: 'compass', xp: 10, reminderTime: '21:45' },
  // Charité
  { id: 'charity_act', title: 'Poser un acte de charité', category: 'charity', icon: 'hand-heart', xp: 20 },
  { id: 'help_someone', title: 'Aider quelqu’un', category: 'charity', icon: 'hand-heart', xp: 15 },
  { id: 'forgive', title: 'Pardonner', category: 'charity', icon: 'heart', xp: 15 },
  { id: 'no_judging', title: 'Éviter de juger', category: 'charity', icon: 'shield', xp: 10 },
  { id: 'check_on_someone', title: 'Prendre des nouvelles d’un proche', category: 'community', icon: 'users', xp: 10, frequency: { kind: 'times_per_week', times: 2 } },
  // Discipline
  { id: 'silence', title: '10 minutes de silence', category: 'discipline', icon: 'leaf', xp: 10 },
  { id: 'no_distractions', title: 'Prier sans téléphone', description: 'Éviter les distractions pendant la prière', category: 'discipline', icon: 'shield', xp: 10 },
  { id: 'self_control', title: 'Un effort de maîtrise de soi', category: 'discipline', icon: 'mountain', xp: 10 },
  { id: 'gratitude', title: 'Rendre grâce pour trois choses', category: 'spirituality', icon: 'smile', xp: 10 },
];

export const DEFAULT_HABIT_IDS = ['morning_prayer', 'noon_prayer', 'bible_reading', 'evening_prayer', 'think_of_god'];

export const templateById = (id: string) => HABIT_TEMPLATES.find((t) => t.id === id);
