import type { ChallengeTemplate } from '@/domain/types';

const repeat = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i));

export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  // — Prière —
  {
    id: 'morning-7', title: '7 jours de prière du matin', subtitle: 'Commencer chaque journée avec Dieu',
    description: 'Avant les écrans et l’agitation, quelques minutes pour offrir ta journée. Une semaine pour installer ce premier réflexe.',
    category: 'prayer', durationDays: 7, difficulty: 'easy', xpPerDay: 10, xpBonus: 50, image: 'sunrise-field', icon: 'sunrise',
    steps: ['Choisis un lieu et une heure fixes', 'Offre ta journée en une phrase', 'Ajoute un Notre Père', 'Lis le psaume du jour', 'Confie une personne à Dieu', 'Prends une minute de silence', 'Rends grâce pour cette semaine'],
    linkedHabitTemplate: 'morning_prayer',
  },
  {
    id: 'rosary-30', title: '30 jours avec le chapelet', subtitle: 'Méditer la vie du Christ avec Marie',
    description: 'Un chapelet par jour (ou une dizaine pour commencer) en méditant les mystères joyeux, lumineux, douloureux et glorieux.',
    category: 'prayer', durationDays: 30, difficulty: 'hard', xpPerDay: 15, xpBonus: 200, image: 'mist-forest', icon: 'circle-dot',
    steps: repeat(30, (i) => ['Mystères joyeux', 'Mystères douloureux', 'Mystères glorieux', 'Mystères lumineux'][i % 4] + ' — une dizaine au moins'),
    linkedHabitTemplate: 'rosary',
  },
  {
    id: 'evening-7', title: '7 jours de prière du soir', subtitle: 'Relire sa journée et rendre grâce',
    description: 'Chaque soir, regarder sa journée sous le regard de Dieu : remercier, demander pardon, confier demain.',
    category: 'prayer', durationDays: 7, difficulty: 'easy', xpPerDay: 10, xpBonus: 50, image: 'night-stars', icon: 'moon',
    steps: ['Merci pour un moment de la journée', 'Pardon pour un manque d’amour', 'Confie une personne', 'Relis un mot entendu', 'Prie le Je vous salue Marie', 'Confie ton lendemain', 'Rends grâce pour la semaine'],
    linkedHabitTemplate: 'evening_prayer',
  },
  {
    id: 'angelus-14', title: '14 jours avec l’Angélus', subtitle: 'Sanctifier le milieu du jour',
    description: 'La prière de l’Incarnation, à midi, pour se rappeler que Dieu rejoint notre quotidien.',
    category: 'prayer', durationDays: 14, difficulty: 'medium', xpPerDay: 10, xpBonus: 80, image: 'poppies', icon: 'bell',
    steps: repeat(14, (i) => (i < 3 ? 'Apprends une strophe de l’Angélus' : 'Prie l’Angélus à midi')),
    linkedHabitTemplate: 'angelus',
  },
  {
    id: 'regularity-21', title: '21 jours pour retrouver la régularité', subtitle: 'Reprendre doucement le chemin de la prière',
    description: 'Pas de performance : 5 minutes par jour, même imparfaites. Trois semaines pour retrouver un rythme qui te ressemble.',
    category: 'prayer', durationDays: 21, difficulty: 'medium', xpPerDay: 10, xpBonus: 120, image: 'bridge-path', icon: 'compass',
    steps: repeat(21, (i) => (i < 7 ? '5 minutes de prière, à heure fixe' : i < 14 ? '7 minutes : ajoute la lecture d’un verset' : '10 minutes : prière, Parole, silence')),
  },
  // — Bible —
  {
    id: 'gospel-7', title: '7 jours dans l’Évangile', subtitle: 'Lire l’Évangile du jour',
    description: 'Chaque jour, lis l’Évangile proposé par la liturgie et garde une phrase pour la journée.',
    category: 'bible', durationDays: 7, difficulty: 'easy', xpPerDay: 10, xpBonus: 50, image: 'bible-coffee', icon: 'book-open',
    steps: repeat(7, () => 'Lis l’Évangile du jour et retiens une phrase'), linkedHabitTemplate: 'gospel',
  },
  {
    id: 'words-of-jesus-30', title: '30 jours avec les paroles de Jésus', subtitle: 'Découvrir l’Évangile selon saint Marc',
    description: 'L’Évangile de Marc est le plus court : un passage par jour pour le parcourir en un mois.',
    category: 'bible', durationDays: 30, difficulty: 'hard', xpPerDay: 12, xpBonus: 180, image: 'bible-hand', icon: 'book-open',
    steps: repeat(30, (i) => `Marc, chapitre ${Math.min(16, Math.floor(i / 1.9) + 1)}`),
  },
  {
    id: 'chapter-14', title: 'Un chapitre par jour pendant 14 jours', subtitle: 'Parcourir les Actes des Apôtres',
    description: 'Quatorze jours pour suivre les premiers pas de l’Église, à raison d’un ou deux chapitres par jour.',
    category: 'bible', durationDays: 14, difficulty: 'medium', xpPerDay: 12, xpBonus: 90, image: 'bible-coffee', icon: 'book-open',
    steps: repeat(14, (i) => `Actes ${i * 2 + 1}${i * 2 + 2 <= 28 ? `–${i * 2 + 2}` : ''}`),
  },
  {
    id: 'verses-7', title: 'Apprendre 7 versets', subtitle: 'Garder la Parole dans son cœur',
    description: 'Un verset par jour à apprendre par cœur, pour le porter dans la journée.',
    category: 'bible', durationDays: 7, difficulty: 'medium', xpPerDay: 10, xpBonus: 60, image: 'forest-light', icon: 'pen-line',
    steps: ['Psaume 22 (23), 1', 'Jean 14, 6', 'Matthieu 11, 28', 'Philippiens 4, 13', '1 Jean 4, 8', 'Jean 15, 5', 'Révise les six versets'],
  },
  // — Spirituels —
  {
    id: 'no-judging-7', title: '7 jours sans jugement', subtitle: 'Regarder l’autre avec bienveillance',
    description: 'Remarquer ses jugements intérieurs et les remplacer par une prière pour la personne.',
    category: 'spiritual', durationDays: 7, difficulty: 'medium', xpPerDay: 10, xpBonus: 60, image: 'forest-lake', icon: 'shield',
    steps: repeat(7, () => 'Remplace un jugement par une prière'),
  },
  {
    id: 'gratitude-7', title: '7 jours de gratitude', subtitle: 'Apprendre à rendre grâce',
    description: 'Chaque soir, nomme trois dons reçus dans ta journée et remercie Dieu pour chacun.',
    category: 'spiritual', durationDays: 7, difficulty: 'easy', xpPerDay: 10, xpBonus: 50, image: 'poppies', icon: 'smile',
    steps: repeat(7, () => 'Écris trois mercis'),
  },
  {
    id: 'silence-14', title: '14 jours de silence quotidien', subtitle: 'Faire de la place pour écouter',
    description: 'Dix minutes de silence chaque jour, sans téléphone, pour se rendre disponible à Dieu.',
    category: 'spiritual', durationDays: 14, difficulty: 'medium', xpPerDay: 10, xpBonus: 90, image: 'pier', icon: 'leaf',
    steps: repeat(14, (i) => `${Math.min(10, 5 + Math.floor(i / 2))} minutes de silence`),
  },
  {
    id: 'patience-30', title: '30 jours pour travailler sa patience', subtitle: '« L’amour prend patience » (1 Co 13, 4)',
    description: 'Chaque jour, une situation concrète pour exercer la patience, et une prière le soir pour relire.',
    category: 'spiritual', durationDays: 30, difficulty: 'hard', xpPerDay: 12, xpBonus: 180, image: 'above-clouds', icon: 'hourglass',
    steps: repeat(30, () => 'Repère une impatience et offre-la à Dieu'),
  },
  {
    id: 'charity-7', title: '7 jours de charité', subtitle: 'Aimer en actes',
    description: 'Un geste concret par jour : un service, une visite, un message, un don.',
    category: 'spiritual', durationDays: 7, difficulty: 'easy', xpPerDay: 12, xpBonus: 60, image: 'forest-light', icon: 'hand-heart',
    steps: ['Rends un service sans qu’on te le demande', 'Appelle une personne seule', 'Fais un don', 'Écoute vraiment quelqu’un', 'Dis merci à une personne oubliée', 'Pardonne une offense', 'Prie pour une personne difficile'],
  },
  // — Liturgiques (proposés uniquement pendant la période réelle) —
  {
    id: 'advent', title: 'Parcours de l’Avent', subtitle: 'Préparer son cœur à Noël',
    description: 'Un pas chaque jour jusqu’au 24 décembre : prière, Parole et un geste d’attention.',
    category: 'liturgical', durationDays: 28, difficulty: 'medium', xpPerDay: 12, xpBonus: 150, image: 'night-stars', icon: 'star',
    steps: repeat(28, (i) => ['Allume un temps de prière', 'Lis l’Évangile du jour', 'Pose un geste d’attention', 'Prends un moment de silence'][i % 4]),
    liturgicalWindow: 'advent',
  },
  {
    id: 'lent', title: 'Parcours de Carême', subtitle: 'Prière, partage, jeûne',
    description: 'Quarante jours pour revenir à Dieu, du mercredi des Cendres à Pâques.',
    category: 'liturgical', durationDays: 46, difficulty: 'hard', xpPerDay: 12, xpBonus: 250, image: 'above-clouds', icon: 'droplet',
    steps: repeat(46, (i) => ['Prière : 10 minutes avec l’Évangile', 'Partage : un don ou un service', 'Jeûne : renonce à une chose superflue'][i % 3]),
    liturgicalWindow: 'lent',
  },
  {
    id: 'rosary-month', title: 'Octobre, mois du Rosaire', subtitle: 'Une dizaine chaque jour avec Marie',
    description: 'L’Église confie le mois d’octobre au Rosaire. Une dizaine par jour, à méditer.',
    category: 'liturgical', durationDays: 31, difficulty: 'medium', xpPerDay: 10, xpBonus: 150, image: 'mist-forest', icon: 'circle-dot',
    steps: repeat(31, () => 'Prie une dizaine en méditant un mystère'),
    liturgicalWindow: 'rosary_month',
  },
  {
    id: 'holy-week', title: 'Semaine sainte', subtitle: 'Suivre le Christ jusqu’à Pâques',
    description: 'Des Rameaux à Pâques, un temps quotidien pour méditer la Passion et la Résurrection.',
    category: 'liturgical', durationDays: 8, difficulty: 'medium', xpPerDay: 15, xpBonus: 100, image: 'pier', icon: 'cross',
    steps: ['Rameaux : l’entrée à Jérusalem', 'Lundi saint : Béthanie', 'Mardi saint : l’annonce de la trahison', 'Mercredi saint : Judas', 'Jeudi saint : la Cène', 'Vendredi saint : la Croix', 'Samedi saint : le silence', 'Pâques : Il est vivant !'],
    liturgicalWindow: 'holy_week',
  },
  {
    id: 'novena-immaculate', title: 'Neuvaine à l’Immaculée Conception', subtitle: 'Neuf jours avant le 8 décembre',
    description: 'Une prière chaque jour pendant neuf jours pour se préparer à la fête de l’Immaculée Conception.',
    category: 'liturgical', durationDays: 9, difficulty: 'easy', xpPerDay: 12, xpBonus: 70, image: 'sunrise-field', icon: 'sparkles',
    steps: repeat(9, (i) => `Jour ${i + 1} : un Je vous salue Marie et une intention`),
    liturgicalWindow: 'novena_immaculate',
  },
  {
    id: 'novena-pentecost', title: 'Neuvaine à l’Esprit Saint', subtitle: 'De l’Ascension à la Pentecôte',
    description: 'La plus ancienne des neuvaines : avec Marie et les Apôtres, attendre l’Esprit Saint.',
    category: 'liturgical', durationDays: 9, difficulty: 'easy', xpPerDay: 12, xpBonus: 70, image: 'sunrise-field', icon: 'flame',
    steps: repeat(9, () => 'Viens, Esprit Saint : prière et silence'),
    liturgicalWindow: 'novena_pentecost',
  },
];

export const challengeTemplateById = (id: string) => CHALLENGE_TEMPLATES.find((c) => c.id === id);
