import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../lib/config';
import type { ThemeColors, ThemeMode } from '../lib/types';

const LIGHT_COLORS: ThemeColors = {
  background: '#F4F7F9',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3F6',
  border: '#DCE4EC',
  text: '#0F172A',
  textMuted: '#526071',
  primary: '#0D9488',
  primarySoft: '#CCFBF1',
  primaryText: '#FFFFFF',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#0369A1',
  infoSoft: '#E0F2FE',
};

const DARK_COLORS: ThemeColors = {
  background: '#0B1220',
  surface: '#131E32',
  surfaceAlt: '#1B2942',
  border: '#253552',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  primary: '#14B8A6',
  primarySoft: '#115E59',
  primaryText: '#042F2E',
  success: '#4ADE80',
  successSoft: '#14532D',
  warning: '#FBBF24',
  warningSoft: '#78350F',
  danger: '#F87171',
  dangerSoft: '#7F1D1D',
  info: '#38BDF8',
  infoSoft: '#0C4A6E',
};

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [notificationsEnabled, setNotificationsState] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedTheme, savedNotif] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.THEME),
          AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED),
        ]);
        if (!mounted) return;
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setMode(savedTheme);
        }
        if (savedNotif === 'true' || savedNotif === 'false') {
          setNotificationsState(savedNotif === 'true');
        }
      } catch {
        // Use defaults
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const toggleTheme = () => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem(STORAGE_KEYS.THEME, next).catch(() => {});
      return next;
    });
  };

  const setNotificationsEnabled = (enabled: boolean) => {
    setNotificationsState(enabled);
    AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED, String(enabled)).catch(() => {});
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      toggleTheme,
      notificationsEnabled,
      setNotificationsEnabled,
    }),
    [mode, notificationsEnabled]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
