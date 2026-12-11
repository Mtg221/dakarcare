import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../lib/config';
import type { ThemeColors, ThemeMode } from '../lib/types';

const LIGHT_COLORS: ThemeColors = {
  background: '#F2F8F9',
  surface: '#FFFFFF',
  surfaceAlt: '#E9F4F6',
  border: '#D5E7EC',
  text: '#0F2933',
  textMuted: '#526D7A',
  primary: '#0B7A88',
  primarySoft: '#D6F3F6',
  primaryText: '#FFFFFF',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#C26D0A',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0284C7',
  infoSoft: '#E0F2FE',
};

const DARK_COLORS: ThemeColors = {
  background: '#08131A',
  surface: '#0F202B',
  surfaceAlt: '#162C3B',
  border: '#1E3A4C',
  text: '#EFF7F9',
  textMuted: '#8DA7B5',
  primary: '#22B8C8',
  primarySoft: '#11434D',
  primaryText: '#041F24',
  success: '#34D399',
  successSoft: '#0D3B2E',
  warning: '#FBBF24',
  warningSoft: '#4A2C0A',
  danger: '#F87171',
  dangerSoft: '#4C1414',
  info: '#38BDF8',
  infoSoft: '#0C3650',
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
