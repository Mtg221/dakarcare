import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { AppointmentStatus } from '../lib/types';

const LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  declined: 'Declined',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { colors } = useTheme();

  const palette = {
    pending: { bg: colors.warningSoft, fg: colors.warning },
    confirmed: { bg: colors.infoSoft, fg: colors.info },
    completed: { bg: colors.successSoft, fg: colors.success },
    cancelled: { bg: colors.surfaceAlt, fg: colors.textMuted },
    declined: { bg: colors.dangerSoft, fg: colors.danger },
  }[status];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      <Text style={[styles.label, { color: palette.fg }]}>{LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
