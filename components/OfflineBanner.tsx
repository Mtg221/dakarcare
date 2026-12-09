import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { formatSyncedTime } from '../lib/cache';

interface OfflineBannerProps {
  visible: boolean;
  lastSyncedAt: string | null;
  onRetry?: () => void;
}

export function OfflineBanner({ visible, lastSyncedAt, onRetry }: OfflineBannerProps) {
  const { colors } = useTheme();
  if (!visible) return null;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.warningSoft, borderColor: colors.warning },
      ]}
    >
      <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
      <Text style={[styles.text, { color: colors.warning }]} numberOfLines={2}>
        Offline mode — showing cached data (synced {formatSyncedTime(lastSyncedAt)})
      </Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={[styles.retry, { color: colors.warning }]}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  retry: {
    fontSize: 12,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});
