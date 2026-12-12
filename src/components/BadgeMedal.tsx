import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { BookOpen, CircleDot, Feather, Flame, Leaf, Lock, Mountain, Star, Sunrise } from 'lucide-react-native';
import type { BadgeDef } from '@/domain/badges';
import { useTheme } from '@/theme/ThemeProvider';

const ICON = { feather: Feather, sunrise: Sunrise, 'book-open': BookOpen, 'circle-dot': CircleDot, mountain: Mountain, flame: Flame, leaf: Leaf, star: Star };

const TIERS = {
  bronze: ['#D9BE93', '#A9805A'],
  silver: ['#E4E4DC', '#A4A79D'],
  gold: ['#E9D59F', '#B8954F'],
} as const;

/** Médaille vectorielle : anneau métallique, centre vert profond, icône fine. */
export function BadgeMedal({ badge, unlocked, size = 72 }: { badge: BadgeDef; unlocked: boolean; size?: number }) {
  const { colors, dark } = useTheme();
  const Icon = ICON[badge.icon];
  const [a, b] = TIERS[badge.tier];
  const gid = `g-${badge.id}-${size}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: unlocked ? 1 : 0.55 }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={unlocked ? a : colors.borderStrong} />
            <Stop offset="1" stopColor={unlocked ? b : colors.border} />
          </LinearGradient>
        </Defs>
        {/* Rosace à 12 pétales */}
        <Path
          d={Array.from({ length: 12 }, (_, i) => {
            const ang = (i * Math.PI * 2) / 12;
            const x = 50 + Math.cos(ang) * 44;
            const y = 50 + Math.sin(ang) * 44;
            return `M50 50 L${x.toFixed(1)} ${y.toFixed(1)}`;
          }).join(' ')}
          stroke={`url(#${gid})`}
          strokeWidth={14}
          strokeLinecap="round"
          opacity={0.35}
        />
        <Circle cx="50" cy="50" r="40" fill={`url(#${gid})`} />
        <Circle cx="50" cy="50" r="33" fill={unlocked ? (dark ? '#183D32' : '#183D32') : colors.surfaceAlt} />
        <Circle cx="50" cy="50" r="33" fill="none" stroke={unlocked ? a : colors.border} strokeWidth="1" opacity="0.7" />
      </Svg>
      <View style={{ position: 'absolute', zIndex: 1, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
        {unlocked ? <Icon size={size * 0.32} color={a} strokeWidth={1.7} /> : <Lock size={size * 0.24} color={colors.textTertiary} strokeWidth={1.7} />}
      </View>
    </View>
  );
}
