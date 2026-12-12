import type { SeasonId } from '@/domain/liturgy';

/**
 * Bibliothèque de versets bibliques (traduction liturgique francophone).
 * Règle éditoriale : uniquement des textes bibliques avec référence exacte — aucune
 * citation attribuée à un saint ou à un personnage historique n'est générée ni inventée.
 * Toute nouvelle entrée doit être relue sur le texte source (AELF) avant publication.
 */
export interface Verse {
  id: string;
  text: string;
  reference: string;
  seasons?: SeasonId[];
}

export const VERSES: Verse[] = [
  { id: 'mt11-28', text: 'Venez à moi, vous tous qui peinez sous le poids du fardeau, et moi, je vous procurerai le repos.', reference: 'Matthieu 11, 28' },
  { id: 'ps23-1', text: 'Le Seigneur est mon berger : je ne manque de rien.', reference: 'Psaume 22 (23), 1' },
  { id: 'jn15-9', text: 'Comme le Père m’a aimé, moi aussi je vous ai aimés. Demeurez dans mon amour.', reference: 'Jean 15, 9' },
  { id: '1th5-17', text: 'Priez sans relâche.', reference: '1 Thessaloniciens 5, 17' },
  { id: '1th5-18', text: 'Rendez grâce en toute circonstance.', reference: '1 Thessaloniciens 5, 18' },
  { id: 'ps119-105', text: 'Une lampe sur mes pas, ta parole, une lumière sur ma route.', reference: 'Psaume 118 (119), 105' },
  { id: 'jn14-6', text: 'Moi, je suis le Chemin, la Vérité et la Vie.', reference: 'Jean 14, 6' },
  { id: 'jn8-12', text: 'Moi, je suis la lumière du monde. Celui qui me suit ne marchera pas dans les ténèbres.', reference: 'Jean 8, 12' },
  { id: 'mt28-20', text: 'Et moi, je suis avec vous tous les jours jusqu’à la fin du monde.', reference: 'Matthieu 28, 20', seasons: ['easter'] },
  { id: 'jn15-12', text: 'Mon commandement, le voici : Aimez-vous les uns les autres comme je vous ai aimés.', reference: 'Jean 15, 12' },
  { id: 'mt5-9', text: 'Heureux les artisans de paix, car ils seront appelés fils de Dieu.', reference: 'Matthieu 5, 9' },
  { id: 'mt5-8', text: 'Heureux les cœurs purs, car ils verront Dieu.', reference: 'Matthieu 5, 8' },
  { id: '1jn4-8', text: 'Dieu est amour.', reference: '1 Jean 4, 8' },
  { id: '2co12-9', text: 'Ma grâce te suffit, car ma puissance donne toute sa mesure dans la faiblesse.', reference: '2 Corinthiens 12, 9' },
  { id: 'ph4-13', text: 'Je peux tout en celui qui me donne la force.', reference: 'Philippiens 4, 13' },
  { id: 'mt6-6', text: 'Quand tu pries, retire-toi dans ta pièce la plus retirée, ferme la porte, et prie ton Père qui est présent dans le secret.', reference: 'Matthieu 6, 6', seasons: ['lent'] },
  { id: 'ps46-11', text: 'Arrêtez ! Sachez que je suis Dieu.', reference: 'Psaume 45 (46), 11' },
  { id: 'lc1-38', text: 'Voici la servante du Seigneur ; que tout m’advienne selon ta parole.', reference: 'Luc 1, 38', seasons: ['advent'] },
  { id: 'lc1-46', text: 'Mon âme exalte le Seigneur, exulte mon esprit en Dieu, mon Sauveur !', reference: 'Luc 1, 46-47', seasons: ['advent', 'christmas'] },
  { id: 'ph4-5', text: 'Le Seigneur est proche.', reference: 'Philippiens 4, 5', seasons: ['advent'] },
  { id: 'mc1-3', text: 'Préparez le chemin du Seigneur, rendez droits ses sentiers.', reference: 'Marc 1, 3', seasons: ['advent'] },
  { id: 'is9-1', text: 'Le peuple qui marchait dans les ténèbres a vu se lever une grande lumière.', reference: 'Isaïe 9, 1', seasons: ['advent', 'christmas'] },
  { id: 'jn1-14', text: 'Et le Verbe s’est fait chair, il a habité parmi nous.', reference: 'Jean 1, 14', seasons: ['christmas'] },
  { id: '1co13-4', text: 'L’amour prend patience ; l’amour rend service.', reference: '1 Corinthiens 13, 4' },
  { id: 'ps34-9', text: 'Goûtez et voyez : le Seigneur est bon !', reference: 'Psaume 33 (34), 9' },
  { id: 'jn3-16', text: 'Dieu a tellement aimé le monde qu’il a donné son Fils unique.', reference: 'Jean 3, 16', seasons: ['lent', 'holy_week'] },
  { id: 'jn15-5', text: 'Celui qui demeure en moi et en qui je demeure, celui-là porte beaucoup de fruit.', reference: 'Jean 15, 5' },
  { id: 'mc5-36', text: 'Ne crains pas, crois seulement.', reference: 'Marc 5, 36' },
  { id: 'lc11-1', text: 'Seigneur, apprends-nous à prier.', reference: 'Luc 11, 1' },
  { id: 'ps62-2', text: 'Je n’ai de repos qu’en Dieu seul ; mon salut vient de lui.', reference: 'Psaume 61 (62), 2' },
  { id: 'jn11-25', text: 'Moi, je suis la résurrection et la vie.', reference: 'Jean 11, 25', seasons: ['easter', 'holy_week'] },
  { id: 'mt7-1', text: 'Ne jugez pas, pour ne pas être jugés.', reference: 'Matthieu 7, 1' },
];

/** Verset déterministe pour une date : le même toute la journée, saisonnier si possible. */
export function verseOfTheDay(date: string, season: SeasonId): Verse {
  const seasonal = VERSES.filter((v) => v.seasons?.includes(season));
  const pool = seasonal.length && hash(date) % 3 !== 0 ? seasonal : VERSES;
  return pool[hash(date + season) % pool.length];
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}
