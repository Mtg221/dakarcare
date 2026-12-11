import { Platform, type ViewStyle } from 'react-native';

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export function getCardShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      boxShadow: isDark
        ? '0 8px 24px rgba(0, 0, 0, 0.35)'
        : '0 6px 20px rgba(11, 59, 70, 0.07)',
    };
  }
  return {
    shadowColor: isDark ? '#000000' : '#0B3B46',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.35 : 0.08,
    shadowRadius: 14,
    elevation: 3,
  };
}

export function getElevatedShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      boxShadow: isDark
        ? '0 12px 32px rgba(0, 0, 0, 0.45)'
        : '0 10px 28px rgba(11, 122, 136, 0.16)',
    };
  }
  return {
    shadowColor: isDark ? '#000000' : '#0B7A88',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isDark ? 0.45 : 0.18,
    shadowRadius: 18,
    elevation: 5,
  };
}
