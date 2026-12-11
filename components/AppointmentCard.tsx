import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getCardShadow, RADIUS } from '../lib/tokens';
import type { Appointment, UserRole } from '../lib/types';
import { StatusBadge } from './StatusBadge';
import { SeverityBadge } from './SeverityBadge';

interface AppointmentCardProps {
  appointment: Appointment;
  viewerRole: UserRole;
  onPress: () => void;
}

export function AppointmentCard({
  appointment,
  viewerRole,
  onPress,
}: AppointmentCardProps) {
  const { colors, isDark } = useTheme();
  const shadow = getCardShadow(isDark);

  const title =
    viewerRole === 'doctor' ? appointment.patient_name : appointment.doctor_name;
  const subtitle =
    viewerRole === 'doctor'
      ? `${appointment.doctor_specialty} Consultation`
      : appointment.doctor_specialty;

  const accentColor = {
    pending: colors.warning,
    confirmed: colors.info,
    completed: colors.success,
    cancelled: colors.border,
    declined: colors.danger,
  }[appointment.status];

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        shadow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: accentColor,
          transform: [{ scale: pressed ? 0.988 : 1 }],
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <StatusBadge status={appointment.status} />
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.metaPill, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name="calendar-outline" size={13} color={colors.primary} />
          <Text style={[styles.metaText, { color: colors.text }]}>{appointment.slot}</Text>
        </View>
        <View style={[styles.metaPill, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons
            name={appointment.mode === 'video' ? 'videocam-outline' : 'call-outline'}
            size={13}
            color={colors.primary}
          />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {appointment.mode === 'video' ? 'Video Call' : 'Audio Call'}
          </Text>
        </View>
        <View style={styles.chevronWrap}>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </View>
      </View>

      {appointment.symptom_snapshot ? (
        <View
          style={[
            styles.symptomBox,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <View style={styles.symptomHeader}>
            <Ionicons name="document-text-outline" size={14} color={colors.primary} />
            <Text
              style={[styles.symptomTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {appointment.symptom_snapshot.title}
            </Text>
            <SeverityBadge severity={appointment.symptom_snapshot.severity} />
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 15,
    marginBottom: 13,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chevronWrap: {
    marginLeft: 'auto',
  },
  symptomBox: {
    marginTop: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  symptomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  symptomTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
});
