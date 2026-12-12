import type { DateKey, Weekday } from './types';

/**
 * Utilitaires de dates "locales". On manipule des DateKey (YYYY-MM-DD) dérivées du
 * fuseau de l'appareil, et on ne fait jamais d'arithmétique en millisecondes sur des
 * instants (sinon les changements d'heure faussent les calculs).
 */
const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDateKey(s: string): s is DateKey {
  const m = KEY_RE.exec(s);
  if (!m) return false;
  const d = parseKey(s);
  return toDateKey(d) === s;
}

/** Midi local : évite toute ambiguïté autour des changements d'heure. */
export function parseKey(key: DateKey): Date {
  const m = KEY_RE.exec(key);
  if (!m) throw new Error(`DateKey invalide : ${key}`);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/** Nombre de jours calendaires entre a et b (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  const da = parseKey(a);
  const db = parseKey(b);
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

export function weekdayOf(key: DateKey): Weekday {
  return parseKey(key).getDay() as Weekday;
}

export function startOfWeek(key: DateKey, weekStartsOn: 0 | 1 = 1): DateKey {
  const wd = weekdayOf(key);
  const delta = (wd - weekStartsOn + 7) % 7;
  return addDays(key, -delta);
}

export function rangeKeys(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  const n = diffDays(from, to);
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

export function compareKeys(a: DateKey, b: DateKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function monthMatrix(year: number, month0: number, weekStartsOn: 0 | 1 = 1): (DateKey | null)[][] {
  const first = toDateKey(new Date(year, month0, 1, 12));
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const lead = (weekdayOf(first) - weekStartsOn + 7) % 7;
  const cells: (DateKey | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toDateKey(new Date(year, month0, d, 12)));
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (DateKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

const WEEKDAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const WEEKDAYS_SHORT_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTHS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatLongDate(key: DateKey): string {
  const d = parseKey(key);
  return cap(`${WEEKDAYS_FR[d.getDay()]} ${d.getDate()} ${MONTHS_FR[d.getMonth()]}`);
}

export function formatDayMonth(key: DateKey): string {
  const d = parseKey(key);
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]}`;
}

export function formatFullDate(key: DateKey): string {
  const d = parseKey(key);
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
}

export function monthLabel(year: number, month0: number): string {
  return cap(`${MONTHS_FR[month0]} ${year}`);
}

export function weekdayShort(wd: number): string {
  return WEEKDAYS_SHORT_FR[wd];
}

export function weekdayLong(wd: number): string {
  return WEEKDAYS_FR[wd];
}

export function isValidTime(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function parseTime(s: string): { hour: number; minute: number } {
  const [h, m] = s.split(':').map(Number);
  return { hour: h, minute: m };
}
