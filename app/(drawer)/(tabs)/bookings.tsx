import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppointments } from '../../../context/AppointmentsContext';
import { useTheme } from '../../../context/ThemeContext';
import { groupPatientAppointments } from '../../../lib/domain';
import { AppointmentCard } from '../../../components/AppointmentCard';
import { OfflineBanner } from '../../../components/OfflineBanner';

export default function PatientBookingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { appointments, loading, isOffline, lastSyncedAt, refresh } = useAppointments();

  const sections = useMemo(
    () => groupPatientAppointments(appointments),
    [appointments]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {loading && appointments.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refresh}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <OfflineBanner
              visible={isOffline}
              lastSyncedAt={lastSyncedAt}
              onRetry={refresh}
            />
          }
          renderSectionHeader={({ section: { title } }) => (
            <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
              {title}
            </Text>
          )}
          renderItem={({ item }) => (
            <AppointmentCard
              appointment={item}
              viewerRole="patient"
              onPress={() => router.push(`/appointment/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No appointments yet
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Browse our doctors to book your first teleconsultation.
              </Text>
              <Pressable
                onPress={() => router.push('/(drawer)/(tabs)')}
                style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.ctaText, { color: colors.primaryText }]}>
                  Find a Doctor
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: {
    padding: 16,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 8,
    marginBottom: 8,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 56,
    gap: 8,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 260 },
  ctaBtn: {
    marginTop: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  ctaText: { fontSize: 14, fontWeight: '700' },
});
