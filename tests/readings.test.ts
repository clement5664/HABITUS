import { describe, expect, it } from 'vitest';
import { decodeEntities, htmlToParagraphs, isQuotation, mainMassIndex, parseAelfMass, pickDailyQuote, readingLabel, zoneForRegion } from '@/domain/readings';

// Extraits courts au format de l'API AELF (GET /v1/messes/{date}/{zone})
const lecture = (type: string, titre: string | null, ref: string, extra: Record<string, unknown> = {}) => ({
  type, titre, ref, contenu: '<p>Première ligne,<br />\nseconde ligne.</p>\n<p>Autre paragraphe.</p>', intro_lue: type === 'evangile' ? 'Évangile de Jésus Christ selon saint Jean' : null,
  refrain_psalmique: null, ref_refrain: null, verset_evangile: null, ref_verset: null, ...extra,
});

const sunday = {
  informations: { date: '2026-12-13', zone: 'romain', couleur: 'rose', jour_liturgique_nom: '3ème Dimanche de l&#39;Avent' },
  messes: [{ nom: 'Messe du jour', lectures: [
    lecture('lecture_1', '« Je tressaille de joie dans le Seigneur »', 'Is 61, 1-2a.10-11'),
    lecture('psaume', null, '88 (89), 4-5', { refrain_psalmique: '<p><strong>Mon âme exulte<br />\nen mon Dieu.</strong><br />\n </p>' }),
    lecture('lecture_2', 'Le témoignage de Paul', '1 Th 5, 16-24'),
    lecture('evangile', '« Au milieu de vous se tient celui que vous ne connaissez pas »', 'Jn 1, 6-8.19-28', { verset_evangile: '<p><strong>Alléluia.</strong><br />\nL’Esprit du Seigneur est sur moi.</p>', ref_verset: 'cf. Is 61, 1' }),
  ] }],
};

describe('lectures AELF', () => {
  it('convertit la réponse en lectures affichables', () => {
    const d = parseAelfMass(sunday, '2026-12-13');
    expect(d.dayName).toBe('3ème Dimanche de l’Avent');
    expect(d.color).toBe('rose');
    const [l1, ps, l2, ev] = d.masses[0].readings;
    expect(l1.label).toBe('Première lecture');
    expect(l1.paragraphs).toEqual([[{ text: 'Première ligne,', bold: false }, { text: 'seconde ligne.', bold: false }], [{ text: 'Autre paragraphe.', bold: false }]]);
    expect(ps.reference).toBe('Ps 88 (89), 4-5');
    expect(ps.refrain).toEqual([[{ text: 'Mon âme exulte', bold: true }, { text: 'en mon Dieu.', bold: true }]]);
    expect(l2.label).toBe('Deuxième lecture');
    expect(ev.intro).toBe('Évangile de Jésus Christ selon saint Jean');
    expect(ev.acclamation?.[0][0]).toEqual({ text: 'Alléluia.', bold: true });
    expect(ev.acclamationReference).toBe('cf. Is 61, 1');
  });

  it('la parole du jour est la citation-titre de l’Évangile', () => {
    const q = pickDailyQuote(parseAelfMass(sunday, '2026-12-13'));
    expect(q).toMatchObject({ text: 'Au milieu de vous se tient celui que vous ne connaissez pas', reference: 'Jn 1, 6-8.19-28', readingLabel: 'Évangile' });
  });

  it('respecte le choix de l’utilisateur, sauf s’il ne désigne pas une citation', () => {
    const d = parseAelfMass(sunday, '2026-12-13');
    expect(pickDailyQuote(d, '0:0')?.text).toBe('Je tressaille de joie dans le Seigneur');
    expect(pickDailyQuote(d, '0:2')?.readingLabel).toBe('Évangile'); // titre non cité → repli sur l'Évangile
    expect(pickDailyQuote(d, '9:9')?.readingLabel).toBe('Évangile');
  });

  it('se replie sur la première lecture si le titre de l’Évangile n’est pas une citation', () => {
    const d = parseAelfMass({ ...sunday, messes: [{ nom: 'Messe du jour', lectures: [lecture('lecture_1', '« Un astre se lève »', 'Nb 24, 2'), lecture('evangile', 'Généalogie', 'Mt 1, 1-17')] }] }, '2026-12-17');
    expect(pickDailyQuote(d)?.text).toBe('Un astre se lève');
  });

  it('choisit la « Messe du jour » quand il y en a plusieurs (Noël)', () => {
    const noel = { ...sunday, messes: [
      { nom: 'Messe de la nuit', lectures: [lecture('evangile', '« Aujourd’hui vous est né un Sauveur »', 'Lc 2, 1-14')] },
      { nom: 'Messe du jour', lectures: [lecture('evangile', '« Le Verbe s’est fait chair »', 'Jn 1, 1-18')] },
    ] };
    const d = parseAelfMass(noel, '2026-12-25');
    expect(mainMassIndex(d)).toBe(1);
    expect(pickDailyQuote(d)?.text).toBe('Le Verbe s’est fait chair');
  });

  it('refuse une réponse vide ou inattendue', () => {
    expect(() => parseAelfMass({}, '2026-12-13')).toThrow();
    expect(() => parseAelfMass({ messes: [] }, '2026-12-13')).toThrow();
    expect(() => parseAelfMass(null, '2026-12-13')).toThrow();
  });

  it('utilitaires', () => {
    expect(readingLabel('lecture_3')).toBe('Troisième lecture');
    expect(readingLabel('cantique')).toBe('Cantique');
    expect(isQuotation('« Allez »')).toBe(true);
    expect(isQuotation('Allez')).toBe(false);
    expect(decodeEntities('l&#39;Avent &amp; Noël')).toBe("l'Avent & Noël");
    expect(htmlToParagraphs('<p> </p>')).toEqual([]);
    expect(htmlToParagraphs('<p>mon Sauveur\u00a0!<br />\n«\u00a0Viens\u00a0»</p>')[0].map((l) => l.text)).toEqual(['mon Sauveur\u00a0!', '«\u00a0Viens\u00a0»']);
    expect(htmlToParagraphs('<p>mon Sauveur !<br />servante ;</p>')[0].map((l) => l.text)).toEqual(['mon Sauveur\u00a0!', 'servante\u00a0;']);
    expect(zoneForRegion('fr')).toBe('france');
    expect(zoneForRegion('us')).toBe('romain');
  });
});
