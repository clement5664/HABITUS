/**
 * Lectures de la messe du jour (source : AELF, traduction liturgique officielle).
 * Fonctions pures : conversion de la réponse de l'API en structure affichable,
 * choix de la « parole du jour ». Aucun texte n'est inventé : tout vient de l'API.
 */
import type { DateKey, LiturgicalRegion } from './types';

export type AelfZone = 'france' | 'belgique' | 'suisse' | 'canada' | 'luxembourg' | 'afrique' | 'romain';

export function zoneForRegion(region: LiturgicalRegion): AelfZone {
  switch (region) {
    case 'fr': return 'france';
    case 'be': return 'belgique';
    case 'ch': return 'suisse';
    case 'ca': return 'canada';
    default: return 'romain';
  }
}

/** Une ligne de texte ; `bold` pour les refrains et acclamations mis en valeur par AELF. */
export interface ReadingLine { text: string; bold: boolean }
export type ReadingParagraph = ReadingLine[];

export interface Reading {
  /** Clé stable dans la journée : `${indexMesse}:${indexLecture}` */
  key: string;
  type: string;
  label: string;
  /** « Lecture du livre du prophète Isaïe » */
  intro: string | null;
  /** Titre AELF : le plus souvent une citation-clé entre guillemets. */
  title: string | null;
  reference: string;
  paragraphs: ReadingParagraph[];
  refrain: ReadingParagraph[] | null;
  refrainReference: string | null;
  acclamation: ReadingParagraph[] | null;
  acclamationReference: string | null;
}

export interface Mass { name: string; readings: Reading[] }

export interface DailyReadings {
  date: DateKey;
  zone: string;
  dayName: string;
  color: string | null;
  masses: Mass[];
  fetchedAt: string;
}

export interface DailyQuote {
  text: string;
  reference: string;
  readingKey: string;
  readingLabel: string;
}

const ORDINALS = ['Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième'];

export function readingLabel(type: string): string {
  const m = /^lecture_(\d+)$/.exec(type);
  if (m) return `${ORDINALS[Number(m[1]) - 1] ?? `${m[1]}e`} lecture`;
  switch (type) {
    case 'psaume': return 'Psaume';
    case 'cantique': return 'Cantique';
    case 'evangile': return 'Évangile';
    case 'epitre': return 'Épître';
    case 'sequence': return 'Séquence';
    default: return type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ');
  }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', mdash: '—', ndash: '–', oelig: 'œ', OElig: 'Œ' };

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n] ?? m);
}

function cleanText(s: string): string {
  // Les espaces insécables (avant ! ? ; : et dans « ») sont conservées : elles évitent une ponctuation seule en début de ligne.
  return decodeEntities(s.replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/ ?([\u00a0\u202f]) ?/g, '$1')
    .replace(/ ([!?;:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').trim();
}

/** HTML AELF (<p>, <br />, <strong>) → paragraphes de lignes. */
export function htmlToParagraphs(html: string | null | undefined): ReadingParagraph[] {
  if (!html) return [];
  const paragraphs = html.split(/<\/p>|<p[^>]*>/i).map((p) => p.trim()).filter(Boolean);
  const out: ReadingParagraph[] = [];
  for (const p of paragraphs) {
    const lines: ReadingLine[] = [];
    let inStrong = false; // le gras peut couvrir plusieurs lignes (<strong>…<br />…</strong>)
    for (const raw of p.split(/<br\s*\/?>/i)) {
      let plain = '';
      let boldChars = 0;
      for (const tok of raw.replace(/\n/g, ' ').split(/(<[^>]+>)/)) {
        if (/^<\s*(strong|b)\b[^>]*>$/i.test(tok)) inStrong = true;
        else if (/^<\s*\/\s*(strong|b)\s*>$/i.test(tok)) inStrong = false;
        else if (!tok.startsWith('<')) {
          const t = cleanText(tok);
          if (t) { plain += tok; if (inStrong) boldChars += t.length; }
        }
      }
      const text = cleanText(plain);
      if (!text) continue;
      lines.push({ text, bold: boldChars >= text.replace(/\s/g, '').length * 0.9 });
    }
    if (lines.length) out.push(lines);
  }
  return out;
}

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function formatReference(type: string, ref: string | null): string {
  if (!ref) return '';
  const r = cleanText(ref);
  // AELF omet parfois « Ps » devant la référence du psaume : « 88 (89), 4-5 »
  return type === 'psaume' && /^\d/.test(r) ? `Ps ${r}` : r;
}

/** Valide et convertit la réponse de `GET /v1/messes/{date}/{zone}`. Lève une erreur si le format est inattendu. */
export function parseAelfMass(json: unknown, date: DateKey, now: Date = new Date()): DailyReadings {
  if (!json || typeof json !== 'object') throw new Error('format_inattendu');
  const root = json as { informations?: Record<string, unknown>; messes?: unknown };
  if (!Array.isArray(root.messes) || root.messes.length === 0) throw new Error('aucune_lecture');
  const info = root.informations ?? {};
  const masses: Mass[] = root.messes.map((m, mi) => {
    const mass = (m ?? {}) as { nom?: unknown; lectures?: unknown };
    const lectures = Array.isArray(mass.lectures) ? mass.lectures : [];
    const readings: Reading[] = lectures.map((l, li) => {
      const x = (l ?? {}) as Record<string, unknown>;
      const type = str(x.type) ?? 'lecture';
      const refrain = htmlToParagraphs(str(x.refrain_psalmique));
      const acclamation = htmlToParagraphs(str(x.verset_evangile));
      const title = str(x.titre);
      return {
        key: `${mi}:${li}`,
        type,
        label: readingLabel(type),
        intro: str(x.intro_lue) ? cleanText(x.intro_lue as string) : null,
        title: title ? cleanText(title) : null,
        reference: formatReference(type, str(x.ref)),
        paragraphs: htmlToParagraphs(str(x.contenu)),
        refrain: refrain.length ? refrain : null,
        refrainReference: str(x.ref_refrain) ? cleanText(x.ref_refrain as string) : null,
        acclamation: acclamation.length ? acclamation : null,
        acclamationReference: str(x.ref_verset) ? cleanText(x.ref_verset as string) : null,
      };
    }).filter((r) => r.paragraphs.length > 0);
    return { name: cleanText(str(mass.nom) ?? 'Messe').replace(/'/g, '’'), readings };
  }).filter((m) => m.readings.length > 0);
  if (!masses.length) throw new Error('aucune_lecture');
  return {
    date,
    zone: str(info.zone) ?? '',
    dayName: cleanText(str(info.jour_liturgique_nom) ?? str(info.ligne1) ?? '').replace(/'/g, '’'),
    color: str(info.couleur),
    masses,
    fetchedAt: now.toISOString(),
  };
}

/** Messe principale : « Messe du jour » si elle existe (Noël en compte quatre), sinon la première. */
export function mainMassIndex(d: DailyReadings): number {
  const i = d.masses.findIndex((m) => /messe du jour/i.test(m.name));
  return i >= 0 ? i : 0;
}

/** Un titre AELF est une citation s'il est entre guillemets français. */
export function isQuotation(title: string | null): title is string {
  return !!title && /^«[\s\S]+»$/.test(title.trim());
}

export function quoteText(title: string): string {
  return title.trim().replace(/^«\s*/, '').replace(/\s*»$/, '').trim();
}

export function findReading(d: DailyReadings, key: string): Reading | undefined {
  for (const m of d.masses) for (const r of m.readings) if (r.key === key) return r;
  return undefined;
}

function toQuote(r: Reading): DailyQuote {
  return { text: quoteText(r.title!), reference: r.reference, readingKey: r.key, readingLabel: r.label };
}

/** Les lectures dont le titre peut devenir la parole du jour (titre-citation). */
export function quotableReadings(d: DailyReadings): Reading[] {
  return d.masses.flatMap((m) => m.readings).filter((r) => isQuotation(r.title));
}

/**
 * Parole du jour : choix de l'utilisateur s'il existe ; sinon la citation-titre de l'Évangile
 * (la phrase retenue par AELF), puis celle de la première ou deuxième lecture.
 */
export function pickDailyQuote(d: DailyReadings, chosenKey?: string | null): DailyQuote | null {
  if (chosenKey) {
    const r = findReading(d, chosenKey);
    if (r && isQuotation(r.title)) return toQuote(r);
  }
  const main = d.masses[mainMassIndex(d)];
  const order = ['evangile', 'lecture_1', 'lecture_2'];
  for (const t of order) {
    const r = main.readings.find((x) => x.type === t && isQuotation(x.title));
    if (r) return toQuote(r);
  }
  const any = quotableReadings(d)[0];
  return any ? toQuote(any) : null;
}
