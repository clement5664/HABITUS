import { addDays, compareKeys, diffDays, toDateKey, weekdayOf, parseKey } from './dates';
import type { DateKey, LiturgicalRegion, LiturgicalWindowId } from './types';

/**
 * Calendrier liturgique romain calculé (aucune date mobile codée en dur).
 * - Pâques : algorithme grégorien (comput « anonyme », Meeus/Jones/Butcher).
 * - Toutes les fêtes mobiles dérivent de Pâques ou de Noël.
 * - Les transferts régionaux (Épiphanie, Ascension, Fête-Dieu) sont configurables.
 * Fonctionne pour n'importe quelle année grégorienne : aucune donnée à maintenir.
 */

export interface RegionConfig {
  label: string;
  epiphanyOnSunday: boolean;
  ascensionOnSunday: boolean;
  corpusChristiOnSunday: boolean;
  extraFeasts: FixedFeast[];
}

interface FixedFeast {
  month: number; // 1-12
  day: number;
  name: string;
  rank: FeastRank;
  marian?: boolean;
}

/** major : jours liturgiques majeurs (Cendres, Semaine sainte) ; sunday : dimanches privilégiés (Avent, Carême, Pâques). */
export type FeastRank = 'major' | 'sunday' | 'solemnity' | 'feast' | 'memorial';

export const REGIONS: Record<LiturgicalRegion, RegionConfig> = {
  universal: { label: 'Calendrier romain général', epiphanyOnSunday: false, ascensionOnSunday: false, corpusChristiOnSunday: false, extraFeasts: [] },
  fr: {
    label: 'France',
    epiphanyOnSunday: true,
    ascensionOnSunday: false,
    corpusChristiOnSunday: true,
    extraFeasts: [
      { month: 1, day: 3, name: 'Sainte Geneviève', rank: 'memorial' },
      { month: 5, day: 30, name: 'Sainte Jeanne d’Arc', rank: 'memorial' },
      { month: 8, day: 25, name: 'Saint Louis', rank: 'memorial' },
      { month: 11, day: 11, name: 'Saint Martin de Tours', rank: 'memorial' },
    ],
  },
  be: { label: 'Belgique', epiphanyOnSunday: true, ascensionOnSunday: false, corpusChristiOnSunday: true, extraFeasts: [] },
  ch: { label: 'Suisse', epiphanyOnSunday: true, ascensionOnSunday: false, corpusChristiOnSunday: false, extraFeasts: [{ month: 9, day: 25, name: 'Saint Nicolas de Flüe', rank: 'feast' }] },
  ca: { label: 'Canada', epiphanyOnSunday: true, ascensionOnSunday: true, corpusChristiOnSunday: true, extraFeasts: [{ month: 7, day: 26, name: 'Sainte Anne', rank: 'feast' }] },
  us: { label: 'États-Unis', epiphanyOnSunday: true, ascensionOnSunday: true, corpusChristiOnSunday: true, extraFeasts: [{ month: 12, day: 12, name: 'Notre-Dame de Guadalupe', rank: 'feast', marian: true }] },
};

export function easterSunday(year: number): DateKey {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toDateKey(new Date(year, month - 1, day, 12));
}

const key = (y: number, m: number, d: number) => toDateKey(new Date(y, m - 1, d, 12));
const sundayOnOrBefore = (k: DateKey) => addDays(k, -weekdayOf(k));

export function firstSundayOfAdvent(year: number): DateKey {
  const christmas = key(year, 12, 25);
  const wd = weekdayOf(christmas);
  const advent4 = addDays(christmas, -(wd === 0 ? 7 : wd));
  return addDays(advent4, -21);
}

export function epiphany(year: number, region: LiturgicalRegion): DateKey {
  if (!REGIONS[region].epiphanyOnSunday) return key(year, 1, 6);
  // Dimanche entre le 2 et le 8 janvier
  const jan2 = key(year, 1, 2);
  return addDays(jan2, (7 - weekdayOf(jan2)) % 7);
}

export function baptismOfTheLord(year: number, region: LiturgicalRegion): DateKey {
  const ep = epiphany(year, region);
  const epDay = parseKey(ep).getDate();
  if (REGIONS[region].epiphanyOnSunday && epDay >= 7) return addDays(ep, 1); // lundi
  // dimanche suivant le 6 janvier (ou l'Épiphanie)
  const base = REGIONS[region].epiphanyOnSunday ? ep : key(year, 1, 6);
  return addDays(base, 7 - weekdayOf(base) || 7);
}

export interface MovableDates {
  easter: DateKey;
  ashWednesday: DateKey;
  laetare: DateKey;
  palmSunday: DateKey;
  holyThursday: DateKey;
  goodFriday: DateKey;
  holySaturday: DateKey;
  divineMercy: DateKey;
  ascension: DateKey;
  pentecost: DateKey;
  trinity: DateKey;
  corpusChristi: DateKey;
  sacredHeart: DateKey;
  immaculateHeart: DateKey;
  christTheKing: DateKey;
  advent1: DateKey;
  gaudete: DateKey;
  holyFamily: DateKey;
  epiphany: DateKey;
  baptism: DateKey;
}

export function movableDates(year: number, region: LiturgicalRegion = 'universal'): MovableDates {
  const easter = easterSunday(year);
  const cfg = REGIONS[region];
  const advent1 = firstSundayOfAdvent(year);
  const christmas = key(year, 12, 25);
  const holyFamily = weekdayOf(christmas) === 0 ? key(year, 12, 30) : addDays(christmas, 7 - weekdayOf(christmas));
  return {
    easter,
    ashWednesday: addDays(easter, -46),
    laetare: addDays(easter, -21),
    palmSunday: addDays(easter, -7),
    holyThursday: addDays(easter, -3),
    goodFriday: addDays(easter, -2),
    holySaturday: addDays(easter, -1),
    divineMercy: addDays(easter, 7),
    ascension: addDays(easter, cfg.ascensionOnSunday ? 42 : 39),
    pentecost: addDays(easter, 49),
    trinity: addDays(easter, 56),
    corpusChristi: addDays(easter, cfg.corpusChristiOnSunday ? 63 : 60),
    sacredHeart: addDays(easter, 68),
    immaculateHeart: addDays(easter, 69),
    christTheKing: addDays(advent1, -7),
    advent1,
    gaudete: addDays(advent1, 14),
    holyFamily,
    epiphany: epiphany(year, region),
    baptism: baptismOfTheLord(year, region),
  };
}

export type SeasonId = 'advent' | 'christmas' | 'ordinary' | 'lent' | 'holy_week' | 'triduum' | 'easter';
export type LiturgicalColor = 'violet' | 'rose' | 'white' | 'green' | 'red';

export interface SeasonInfo {
  id: SeasonId;
  name: string;
  week?: number;
  label: string;
  color: LiturgicalColor;
  start: DateKey;
  end: DateKey;
  description: string;
}

const SEASON_TEXT: Record<SeasonId, { name: string; description: string }> = {
  advent: { name: 'Avent', description: 'Un temps d’attente et de préparation à la venue du Seigneur.' },
  christmas: { name: 'Temps de Noël', description: 'Le temps de la joie : Dieu se fait proche, Il vient habiter parmi nous.' },
  ordinary: { name: 'Temps ordinaire', description: 'Le temps de la vie quotidienne avec le Christ, semaine après semaine.' },
  lent: { name: 'Carême', description: 'Quarante jours de prière, de partage et de conversion vers Pâques.' },
  holy_week: { name: 'Semaine sainte', description: 'Nous suivons le Christ de son entrée à Jérusalem jusqu’à sa Passion.' },
  triduum: { name: 'Triduum pascal', description: 'Le cœur de l’année : la Passion, la mort et la Résurrection du Christ.' },
  easter: { name: 'Temps pascal', description: 'Cinquante jours de joie pour célébrer le Ressuscité, jusqu’à la Pentecôte.' },
};

const ordinal = (n: number) => (n === 1 ? '1re' : `${n}e`);

export function seasonFor(date: DateKey, region: LiturgicalRegion = 'universal'): SeasonInfo {
  const y = parseKey(date).getFullYear();
  const cur = movableDates(y, region);
  const mk = (id: SeasonId, start: DateKey, end: DateKey, color: LiturgicalColor, week?: number): SeasonInfo => {
    const t = SEASON_TEXT[id];
    const label = week ? `${ordinal(week)} semaine ${id === 'ordinary' ? 'du temps ordinaire' : id === 'advent' ? 'de l’Avent' : id === 'lent' ? 'de Carême' : id === 'easter' ? 'du temps pascal' : ''}`.trim() : t.name;
    return { id, name: t.name, week, label, color, start, end, description: t.description };
  };

  const christmasThis = key(y, 12, 25);
  if (compareKeys(date, cur.advent1) >= 0 && compareKeys(date, key(y, 12, 24)) <= 0) {
    const week = Math.floor(diffDays(cur.advent1, date) / 7) + 1;
    const color: LiturgicalColor = date === cur.gaudete ? 'rose' : 'violet';
    return mk('advent', cur.advent1, key(y, 12, 24), color, week);
  }
  if (compareKeys(date, christmasThis) >= 0) {
    return mk('christmas', christmasThis, movableDates(y + 1, region).baptism, 'white');
  }
  if (compareKeys(date, cur.baptism) <= 0) {
    return mk('christmas', key(y - 1, 12, 25), cur.baptism, 'white');
  }
  if (compareKeys(date, cur.ashWednesday) < 0) {
    const s0 = sundayOnOrBefore(cur.baptism);
    const week = Math.floor(diffDays(s0, date) / 7) + 1;
    return mk('ordinary', addDays(cur.baptism, 1), addDays(cur.ashWednesday, -1), 'green', week);
  }
  if (compareKeys(date, cur.palmSunday) < 0) {
    const firstSunday = addDays(cur.ashWednesday, 4);
    const week = compareKeys(date, firstSunday) < 0 ? 0 : Math.floor(diffDays(firstSunday, date) / 7) + 1;
    const s = mk('lent', cur.ashWednesday, addDays(cur.palmSunday, -1), date === cur.laetare ? 'rose' : 'violet', week || undefined);
    if (!week) s.label = 'Entrée en Carême';
    return s;
  }
  if (compareKeys(date, cur.holyThursday) < 0) {
    return mk('holy_week', cur.palmSunday, addDays(cur.holyThursday, -1), date === cur.palmSunday ? 'red' : 'violet');
  }
  if (compareKeys(date, cur.easter) < 0) {
    return mk('triduum', cur.holyThursday, cur.holySaturday, date === cur.goodFriday ? 'red' : 'white');
  }
  if (compareKeys(date, cur.pentecost) <= 0) {
    const week = Math.floor(diffDays(cur.easter, date) / 7) + 1;
    return mk('easter', cur.easter, cur.pentecost, date === cur.pentecost ? 'red' : 'white', week);
  }
  // Temps ordinaire après la Pentecôte : semaines comptées à rebours depuis le Christ Roi (34e).
  const week = 34 - Math.round(diffDays(sundayOnOrBefore(date), cur.christTheKing) / 7);
  return mk('ordinary', addDays(cur.pentecost, 1), addDays(cur.advent1, -1), 'green', week);
}

export interface Celebration {
  date: DateKey;
  name: string;
  rank: FeastRank;
  marian?: boolean;
  movable?: boolean;
}

const FIXED: FixedFeast[] = [
  { month: 1, day: 1, name: 'Sainte Marie, Mère de Dieu', rank: 'solemnity', marian: true },
  { month: 1, day: 25, name: 'Conversion de saint Paul', rank: 'feast' },
  { month: 2, day: 2, name: 'Présentation du Seigneur au Temple', rank: 'feast' },
  { month: 2, day: 11, name: 'Notre-Dame de Lourdes', rank: 'memorial', marian: true },
  { month: 2, day: 22, name: 'Chaire de saint Pierre', rank: 'feast' },
  { month: 4, day: 29, name: 'Sainte Catherine de Sienne', rank: 'feast' },
  { month: 5, day: 31, name: 'Visitation de la Vierge Marie', rank: 'feast', marian: true },
  { month: 6, day: 24, name: 'Nativité de saint Jean-Baptiste', rank: 'solemnity' },
  { month: 6, day: 29, name: 'Saints Pierre et Paul', rank: 'solemnity' },
  { month: 7, day: 11, name: 'Saint Benoît', rank: 'feast' },
  { month: 7, day: 22, name: 'Sainte Marie-Madeleine', rank: 'feast' },
  { month: 8, day: 4, name: 'Saint Jean-Marie Vianney', rank: 'memorial' },
  { month: 8, day: 6, name: 'Transfiguration du Seigneur', rank: 'feast' },
  { month: 8, day: 15, name: 'Assomption de la Vierge Marie', rank: 'solemnity', marian: true },
  { month: 9, day: 8, name: 'Nativité de la Vierge Marie', rank: 'feast', marian: true },
  { month: 9, day: 14, name: 'La Croix glorieuse', rank: 'feast' },
  { month: 9, day: 15, name: 'Notre-Dame des Douleurs', rank: 'memorial', marian: true },
  { month: 9, day: 29, name: 'Saints Michel, Gabriel et Raphaël', rank: 'feast' },
  { month: 10, day: 1, name: 'Sainte Thérèse de l’Enfant-Jésus', rank: 'memorial' },
  { month: 10, day: 4, name: 'Saint François d’Assise', rank: 'memorial' },
  { month: 10, day: 7, name: 'Notre-Dame du Rosaire', rank: 'memorial', marian: true },
  { month: 11, day: 1, name: 'Tous les Saints', rank: 'solemnity' },
  { month: 11, day: 2, name: 'Commémoration de tous les fidèles défunts', rank: 'feast' },
  { month: 11, day: 21, name: 'Présentation de la Vierge Marie', rank: 'memorial', marian: true },
  { month: 12, day: 25, name: 'Nativité du Seigneur — Noël', rank: 'solemnity' },
  { month: 12, day: 26, name: 'Saint Étienne', rank: 'feast' },
  { month: 12, day: 27, name: 'Saint Jean, apôtre', rank: 'feast' },
  { month: 12, day: 28, name: 'Saints Innocents', rank: 'feast' },
];

/** Toutes les célébrations principales d'une année civile, transferts compris. */
export function celebrationsForYear(year: number, region: LiturgicalRegion = 'universal'): Celebration[] {
  const m = movableDates(year, region);
  const list: Celebration[] = [];
  const isLentSunday = (d: DateKey) => weekdayOf(d) === 0 && compareKeys(d, m.ashWednesday) > 0 && compareKeys(d, m.easter) < 0;
  const inHolyWeekOrOctave = (d: DateKey) => compareKeys(d, m.palmSunday) >= 0 && compareKeys(d, m.divineMercy) <= 0;

  for (const f of [...FIXED, ...REGIONS[region].extraFeasts]) {
    const date = key(year, f.month, f.day);
    // Mémoires tombant un dimanche ou en Carême/Semaine sainte : non affichées (elles cèdent la place).
    if (f.rank === 'memorial' && (weekdayOf(date) === 0 || (compareKeys(date, m.ashWednesday) >= 0 && compareKeys(date, m.divineMercy) <= 0))) continue;
    list.push({ date, name: f.name, rank: f.rank, marian: f.marian });
  }

  // Saint Joseph (19 mars) et Annonciation (25 mars) : règles de transfert.
  let joseph = key(year, 3, 19);
  if (inHolyWeekOrOctave(joseph)) joseph = addDays(m.palmSunday, -1);
  else if (isLentSunday(joseph)) joseph = addDays(joseph, 1);
  list.push({ date: joseph, name: 'Saint Joseph, époux de la Vierge Marie', rank: 'solemnity' });

  let annunciation = key(year, 3, 25);
  if (inHolyWeekOrOctave(annunciation)) annunciation = addDays(m.divineMercy, 1);
  else if (isLentSunday(annunciation)) annunciation = addDays(annunciation, 1);
  list.push({ date: annunciation, name: 'Annonciation du Seigneur', rank: 'solemnity', marian: true });

  let immaculate = key(year, 12, 8);
  if (weekdayOf(immaculate) === 0) immaculate = addDays(immaculate, 1);
  list.push({ date: immaculate, name: 'Immaculée Conception de la Vierge Marie', rank: 'solemnity', marian: true });

  const mov: [keyof MovableDates, string, FeastRank, boolean?][] = [
    ['epiphany', 'Épiphanie du Seigneur', 'solemnity'],
    ['baptism', 'Baptême du Seigneur', 'feast'],
    ['ashWednesday', 'Mercredi des Cendres', 'major'],
    ['palmSunday', 'Dimanche des Rameaux et de la Passion', 'sunday'],
    ['holyThursday', 'Jeudi saint', 'major'],
    ['goodFriday', 'Vendredi saint', 'major'],
    ['holySaturday', 'Samedi saint — Vigile pascale', 'major'],
    ['easter', 'Dimanche de Pâques', 'solemnity'],
    ['divineMercy', 'Dimanche de la Divine Miséricorde', 'sunday'],
    ['ascension', 'Ascension du Seigneur', 'solemnity'],
    ['pentecost', 'Pentecôte', 'solemnity'],
    ['trinity', 'Sainte Trinité', 'solemnity'],
    ['corpusChristi', 'Saint-Sacrement du Corps et du Sang du Christ', 'solemnity'],
    ['sacredHeart', 'Sacré-Cœur de Jésus', 'solemnity'],
    ['immaculateHeart', 'Cœur immaculé de Marie', 'memorial', true],
    ['christTheKing', 'Christ, Roi de l’univers', 'solemnity'],
    ['advent1', '1er dimanche de l’Avent', 'sunday'],
    ['gaudete', '3e dimanche de l’Avent — Gaudete', 'sunday'],
    ['holyFamily', 'Sainte Famille', 'feast'],
  ];
  for (const [k, name, rank, marian] of mov) list.push({ date: m[k], name, rank, marian, movable: true });
  // Marie, Mère de l'Église : lundi de Pentecôte
  list.push({ date: addDays(m.pentecost, 1), name: 'Bienheureuse Vierge Marie, Mère de l’Église', rank: 'memorial', marian: true, movable: true });

  // Une célébration "solennité" mobile remplace une mémoire le même jour.
  const byDate = new Map<DateKey, Celebration[]>();
  for (const c of list) byDate.set(c.date, [...(byDate.get(c.date) ?? []), c]);
  // Dimanches privilégiés et jours majeurs priment sur les solennités (tableau de préséance).
  const rankOrder: Record<FeastRank, number> = { major: 0, sunday: 0, solemnity: 1, feast: 2, memorial: 3 };
  const out: Celebration[] = [];
  for (const [, cs] of byDate) {
    cs.sort((a, b) => rankOrder[a.rank] - rankOrder[b.rank]);
    out.push(cs[0]);
  }
  return out.sort((a, b) => compareKeys(a.date, b.date));
}

export function celebrationOn(date: DateKey, region: LiturgicalRegion = 'universal'): Celebration | undefined {
  const y = parseKey(date).getFullYear();
  return celebrationsForYear(y, region).find((c) => c.date === date);
}

export function upcomingCelebrations(from: DateKey, count: number, region: LiturgicalRegion = 'universal'): Celebration[] {
  const y = parseKey(from).getFullYear();
  return [...celebrationsForYear(y, region), ...celebrationsForYear(y + 1, region)]
    .filter((c) => compareKeys(c.date, from) >= 0)
    .slice(0, count);
}

export interface DateWindow {
  start: DateKey;
  end: DateKey;
}

function windowInYear(id: LiturgicalWindowId, year: number, region: LiturgicalRegion): DateWindow {
  const m = movableDates(year, region);
  switch (id) {
    case 'advent':
      return { start: m.advent1, end: key(year, 12, 24) };
    case 'lent':
      return { start: m.ashWednesday, end: m.holySaturday };
    case 'holy_week':
      return { start: m.palmSunday, end: m.easter };
    case 'rosary_month':
      return { start: key(year, 10, 1), end: key(year, 10, 31) };
    case 'novena_immaculate':
      return { start: key(year, 11, 29), end: key(year, 12, 7) };
    case 'novena_pentecost':
      // Neuvaine traditionnelle : du vendredi après l'Ascension (jeudi) à la veille de Pentecôte.
      return { start: addDays(m.easter, 40), end: addDays(m.easter, 48) };
  }
}

/** Fenêtre en cours ou prochaine (fin >= date). */
export function liturgicalWindow(id: LiturgicalWindowId, date: DateKey, region: LiturgicalRegion = 'universal'): DateWindow & { isOpen: boolean; remainingDays: number } {
  const y = parseKey(date).getFullYear();
  let w = windowInYear(id, y, region);
  if (compareKeys(w.end, date) < 0) w = windowInYear(id, y + 1, region);
  const isOpen = compareKeys(date, w.start) >= 0 && compareKeys(date, w.end) <= 0;
  const remainingDays = isOpen ? diffDays(date, w.end) + 1 : diffDays(w.start, w.end) + 1;
  return { ...w, isOpen, remainingDays };
}

export const COLOR_HEX: Record<LiturgicalColor, string> = {
  violet: '#6B4E7A',
  rose: '#C98A9B',
  white: '#C4A66A',
  green: '#3F7A5C',
  red: '#A4473F',
};

export const COLOR_LABEL: Record<LiturgicalColor, string> = {
  violet: 'Violet',
  rose: 'Rose',
  white: 'Blanc',
  green: 'Vert',
  red: 'Rouge',
};
