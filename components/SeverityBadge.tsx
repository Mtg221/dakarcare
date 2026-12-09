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
      <Text style={[styles.label, { color: palette.fg }]}>{LABELS[severity]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
});
