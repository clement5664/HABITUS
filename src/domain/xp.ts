import type { XpTransaction } from './types';

/**
 * Les XP récompensent la régularité — jamais la valeur spirituelle d'une personne.
 * Courbe : seuil(n) = 100·(n−1)² + 150·(n−1)  → environ deux mois de régularité pour le niveau 7.
 */
export const LEVEL_NAMES = [
  'En chemin',
  'Déterminé',
  'Persévérant',
  'Le disciple',
  'Fervent',
  'Fidèle',
  'Enraciné',
] as const;

export const LEVEL_CAPTIONS = [
  'Chaque chemin commence par un premier pas.',
  'Tu as décidé de faire de la place à Dieu.',
  'La régularité se construit petit à petit.',
  'Tu mets tes pas dans ceux du Christ.',
  'Ta routine devient une respiration.',
  'Jour après jour, tu restes fidèle.',
  'Tes habitudes ont pris racine.',
];

export function thresholdForLevel(level: number): number {
  const n = Math.max(1, Math.floor(level)) - 1;
  return 100 * n * n + 150 * n;
}

export function levelForXp(xp: number): number {
  let lvl = 1;
  while (thresholdForLevel(lvl + 1) <= Math.max(0, xp)) lvl++;
  return lvl;
}

export function levelName(level: number): string {
  if (level <= LEVEL_NAMES.length) return LEVEL_NAMES[level - 1];
  return `${LEVEL_NAMES[LEVEL_NAMES.length - 1]} · ${level - LEVEL_NAMES.length + 1}`;
}

export function levelCaption(level: number): string {
  return LEVEL_CAPTIONS[Math.min(level, LEVEL_CAPTIONS.length) - 1];
}

export interface LevelProgress {
  level: number;
  name: string;
  xp: number;
  currentFloor: number;
  nextThreshold: number;
  intoLevel: number;
  span: number;
  ratio: number;
}

export function levelProgress(xp: number): LevelProgress {
  const safe = Math.max(0, xp);
  const level = levelForXp(safe);
  const currentFloor = thresholdForLevel(level);
  const nextThreshold = thresholdForLevel(level + 1);
  const span = nextThreshold - currentFloor;
  const intoLevel = safe - currentFloor;
  return { level, name: levelName(level), xp: safe, currentFloor, nextThreshold, intoLevel, span, ratio: span ? intoLevel / span : 0 };
}

export function totalXp(ledger: XpTransaction[]): number {
  return Math.max(0, ledger.reduce((s, t) => s + t.amount, 0));
}

/**
 * Solde net par clé de source : permet de vérifier l'idempotence (une source ne
 * peut jamais être créditée plus d'une fois à un instant donné).
 */
export function netBySource(ledger: XpTransaction[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of ledger) m.set(t.sourceKey, (m.get(t.sourceKey) ?? 0) + t.amount);
  return m;
}

export const XP_LIMITS = { min: 0, max: 100 } as const;

export const habitSourceKey = (habitId: string, date: string, index: number) => `habit:${habitId}:${date}:${index}`;
export const challengeStepKey = (ucId: string, attempt: number, date: string) => `challenge:${ucId}:${attempt}:${date}`;
export const challengeBonusKey = (ucId: string, attempt: number) => `challenge-bonus:${ucId}:${attempt}`;
