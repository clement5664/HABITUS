import React from 'react';
import {
  Bell, BookOpen, Church, CircleDot, Clock, Compass, Cross, Droplet, Feather, Flame, HandHeart, Heart, Hourglass,
  Leaf, Moon, Mountain, PenLine, Shield, Smile, Sparkles, Star, Sun, Sunrise, Users, type LucideIcon,
} from 'lucide-react-native';
import type { IconName } from '@/domain/types';

export const ICONS: Record<IconName, LucideIcon> = {
  sunrise: Sunrise, sun: Sun, moon: Moon, 'book-open': BookOpen, heart: Heart, flame: Flame, church: Church,
  'hand-heart': HandHeart, sparkles: Sparkles, leaf: Leaf, feather: Feather, bell: Bell, 'circle-dot': CircleDot,
  hourglass: Hourglass, users: Users, smile: Smile, cross: Cross, star: Star, droplet: Droplet, mountain: Mountain,
  compass: Compass, 'pen-line': PenLine, shield: Shield, clock: Clock,
};

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function Icon({ name, size = 20, color, strokeWidth = 1.6 }: { name: IconName; size?: number; color: string; strokeWidth?: number }) {
  const C = ICONS[name] ?? Sparkles;
  return <C size={size} color={color} strokeWidth={strokeWidth} />;
}
