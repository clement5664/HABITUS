import { parseAelfMass, type AelfZone, type DailyReadings } from '@/domain/readings';
import type { DateKey } from '@/domain/types';

const AELF_API = 'https://api.aelf.org/v1/messes';

export class ReadingsError extends Error {
  constructor(public code: 'offline' | 'not_found' | 'server' | 'format') { super(code); }
}

/** Télécharge les lectures de la messe (AELF). Délai maximal 12 s. */
export async function fetchDailyReadings(date: DateKey, zone: AelfZone): Promise<DailyReadings> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12_000);
  let res: Response;
  try {
    res = await fetch(`${AELF_API}/${date}/${zone}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
  } catch {
    throw new ReadingsError('offline');
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 404) throw new ReadingsError('not_found');
  if (!res.ok) throw new ReadingsError('server');
  try {
    return parseAelfMass(await res.json(), date);
  } catch {
    throw new ReadingsError('format');
  }
}

export function readingsErrorMessage(e: unknown): string {
  const code = e instanceof ReadingsError ? e.code : 'offline';
  switch (code) {
    case 'not_found': return 'Les lectures de ce jour ne sont pas encore disponibles.';
    case 'server': return 'Le service des lectures ne répond pas pour le moment. Réessaie un peu plus tard.';
    case 'format': return 'Les lectures n’ont pas pu être lues correctement.';
    default: return 'Pas de connexion : les lectures s’afficheront dès le retour du réseau.';
  }
}
