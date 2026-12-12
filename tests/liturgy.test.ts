import { describe, expect, it } from 'vitest';
import { celebrationOn, celebrationsForYear, easterSunday, firstSundayOfAdvent, liturgicalWindow, movableDates, seasonFor } from '@/domain/liturgy';

describe('comput de Pâques (dates de référence)', () => {
  const known: Record<number, string> = {
    2019: '2019-04-21', 2020: '2020-04-12', 2021: '2021-04-04', 2022: '2022-04-17', 2023: '2023-04-09', 2024: '2024-03-31',
    2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2029: '2029-04-01', 2030: '2030-04-21', 2038: '2038-04-25',
  };
  for (const [y, d] of Object.entries(known)) it(`Pâques ${y}`, () => expect(easterSunday(Number(y))).toBe(d));
});

describe('fêtes mobiles', () => {
  it('2026', () => {
    const m = movableDates(2026, 'universal');
    expect(m.ashWednesday).toBe('2026-02-18');
    expect(m.palmSunday).toBe('2026-03-29');
    expect(m.ascension).toBe('2026-05-14');
    expect(m.pentecost).toBe('2026-05-24');
    expect(m.christTheKing).toBe('2026-11-22');
    expect(m.advent1).toBe('2026-11-29');
  });
  it('1er dimanche de l’Avent', () => {
    expect(firstSundayOfAdvent(2025)).toBe('2025-11-30');
    expect(firstSundayOfAdvent(2027)).toBe('2027-11-28');
    expect(firstSundayOfAdvent(2028)).toBe('2028-12-03');
  });
  it('transferts régionaux : Épiphanie et Fête-Dieu en France, Ascension au Canada', () => {
    expect(movableDates(2027, 'fr').epiphany).toBe('2027-01-03');
    expect(movableDates(2027, 'universal').epiphany).toBe('2027-01-06');
    expect(movableDates(2026, 'fr').corpusChristi).toBe('2026-06-07');
    expect(movableDates(2026, 'universal').corpusChristi).toBe('2026-06-04');
    expect(movableDates(2026, 'ca').ascension).toBe('2026-05-17');
  });
  it('Immaculée Conception transférée au lundi quand le 8 décembre est un dimanche', () => {
    expect(celebrationsForYear(2024).find((c) => c.name.startsWith('Immaculée'))?.date).toBe('2024-12-09');
    expect(celebrationOn('2026-12-08')?.name).toMatch(/Immaculée/);
  });
  it('Annonciation transférée hors de la Semaine sainte (2024 → 8 avril)', () => {
    expect(celebrationsForYear(2024).find((c) => c.name.startsWith('Annonciation'))?.date).toBe('2024-04-08');
  });
});

describe('temps liturgiques', () => {
  it('12 décembre 2026 : 2e semaine de l’Avent', () => {
    const s = seasonFor('2026-12-12', 'fr');
    expect(s.id).toBe('advent');
    expect(s.week).toBe(2);
  });
  it('Gaudete en rose, Noël, Carême, Semaine sainte, temps pascal, temps ordinaire', () => {
    expect(seasonFor('2026-12-13').color).toBe('rose');
    expect(seasonFor('2026-12-25').id).toBe('christmas');
    expect(seasonFor('2027-01-05').id).toBe('christmas');
    expect(seasonFor('2026-03-01').id).toBe('lent');
    expect(seasonFor('2026-03-31').id).toBe('holy_week');
    expect(seasonFor('2026-04-03').id).toBe('triduum');
    expect(seasonFor('2026-04-12').id).toBe('easter');
    expect(seasonFor('2026-07-01').id).toBe('ordinary');
  });
  it('numérotation du temps ordinaire', () => {
    expect(seasonFor('2026-11-22').week).toBe(34); // Christ Roi
    expect(seasonFor('2026-01-18').week).toBe(2); // 2e dimanche du TO 2026
  });
});

describe('fenêtres des défis liturgiques', () => {
  it('Avent ouvert le 12/12/2026, Carême 2027 à venir', () => {
    const a = liturgicalWindow('advent', '2026-12-12');
    expect(a.isOpen).toBe(true);
    expect(a.remainingDays).toBe(13);
    const l = liturgicalWindow('lent', '2026-12-12');
    expect(l.isOpen).toBe(false);
    expect(l.start).toBe('2027-02-10');
    expect(liturgicalWindow('rosary_month', '2026-12-12').start).toBe('2027-10-01');
  });
});
