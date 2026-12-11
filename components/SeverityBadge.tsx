import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { SymptomSeverity } from '../lib/types';

const LABELS: Record<SymptomSeverity, string> = {
  mild: 'Mild',
  moderate: 'Moderate',
  severe: 'Severe',
};

export function SeverityBadge({ severity }: { severity: SymptomSeverity }) {
  const { colors } = useTheme();

  const palette = {
    mild: { bg: colors.successSoft, fg: colors.success },
    moderate: { bg: colors.warningSoft, fg: colors.warning },
    severe: { bg: colors.dangerSoft, fg: colors.danger },
  }[severity];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      <Text style={[styles.label, { color: palette.fg }]}>{LABELS[severity]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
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
  },
});
