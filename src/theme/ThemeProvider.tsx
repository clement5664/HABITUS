import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { darkColors, lightColors, type ThemeColors } from './tokens';

export interface Theme {
  colors: ThemeColors;
  dark: boolean;
}

const ThemeContext = createContext<Theme>({ colors: lightColors, dark: false });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pref = useAppStore((s) => s.preferences.theme);
  const system = useColorScheme();
  const dark = pref === 'dark' || (pref === 'system' && system === 'dark');
  const value = useMemo(() => ({ colors: dark ? darkColors : lightColors, dark }), [dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/** Fabrique de styles dépendant du thème, mémoïsée. */
export function useStyles<T>(factory: (c: ThemeColors, dark: boolean) => T): T {
  const { colors, dark } = useTheme();
  return useMemo(() => factory(colors, dark), [colors, dark, factory]);
}
