import type { ImageKey } from '@/domain/types';

/** Photographies Unsplash (licence Unsplash) embarquées pour fonctionner hors ligne. */
export const IMAGES: Record<ImageKey, number> = {
  'mist-forest': require('../../assets/images/mist-forest.jpg'),
  'forest-light': require('../../assets/images/forest-light.jpg'),
  'bible-coffee': require('../../assets/images/bible-coffee.jpg'),
  'bridge-path': require('../../assets/images/bridge-path.jpg'),
  poppies: require('../../assets/images/poppies.jpg'),
  'sunrise-field': require('../../assets/images/sunrise-field.jpg'),
  'forest-lake': require('../../assets/images/forest-lake.jpg'),
  'bible-hand': require('../../assets/images/bible-hand.jpg'),
  'above-clouds': require('../../assets/images/above-clouds.jpg'),
  pier: require('../../assets/images/pier.jpg'),
  'night-stars': require('../../assets/images/night-stars.jpg'),
};

export const IMAGE_KEYS = Object.keys(IMAGES) as ImageKey[];
