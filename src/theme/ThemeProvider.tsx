import { kv } from '@/lib/kv';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { palette, type ColorTokens } from './tokens';

export type ThemePref = 'system' | 'light' | 'dark';

type ThemeValue = {
  colors: ColorTokens;
  scheme: 'light' | 'dark';
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);
const KEY = 'theme.pref';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>(() => (kv.get(KEY) as ThemePref | null) ?? 'system');

  const value = useMemo<ThemeValue>(() => {
    const scheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
    return {
      colors: palette[scheme],
      scheme,
      pref,
      setPref: (p) => {
        kv.set(KEY, p);
        setPrefState(p);
      },
    };
  }, [pref, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used inside ThemeProvider');
  return v;
}
