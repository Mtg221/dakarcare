import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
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
  const { colors } = useTheme();
  const title =
    viewerRole === 'doctor' ? appointment.patient_name : appointment.doctor_name;
  const subtitle =
    viewerRole === 'doctor'
      ? `${appointment.doctor_specialty} Consultation`
      : appointment.doctor_specialty;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.92 : 1,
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
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={14} color={colors.primary} />
          <Text style={[styles.metaText, { color: colors.text }]}>{appointment.slot}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons
            name={appointment.mode === 'video' ? 'videocam-outline' : 'call-outline'}
            size={14}
            color={colors.primary}
          />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {appointment.mode === 'video' ? 'Video' : 'Audio'}
          </Text>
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
            <Text
              style={[styles.symptomTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              Symptom: {appointment.symptom_snapshot.title}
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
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
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600',
  },
  symptomBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  symptomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  symptomTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
});
