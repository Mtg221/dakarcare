import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useAppointments } from '../../../context/AppointmentsContext';
import { useTheme } from '../../../context/ThemeContext';
import { groupDoctorAppointments } from '../../../lib/domain';
import { getElevatedShadow, RADIUS } from '../../../lib/tokens';
import { AppointmentCard } from '../../../components/AppointmentCard';
import { OfflineBanner } from '../../../components/OfflineBanner';

export default function DoctorScheduleScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const heroShadow = getElevatedShadow(isDark);
  const { appointments, loading, isOffline, lastSyncedAt, refresh } = useAppointments();

  const sections = useMemo(
    () => groupDoctorAppointments(appointments),
    [appointments]
  );

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerBlock}>
        <View
          style={[
            styles.heroCard,
            heroShadow,
            { backgroundColor: colors.primary },
          ]}
        >
          <View style={styles.heroDecorCircle} />
          <Text style={styles.heroEyebrow}>DOCTOR PORTAL</Text>
          <Text style={styles.greeting}>
            {user?.full_name ?? 'Doctor Schedule'}
          </Text>
          <Text style={styles.subGreeting}>
            Review incoming requests, patient symptom notes, and consultations
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{pendingCount}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{confirmedCount}</Text>
              <Text style={styles.statLabel}>Confirmed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{completedCount}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
        </View>
      </View>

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
              viewerRole="doctor"
              onPress={() => router.push(`/appointment/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="clipboard-outline" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No consultations yet
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Pull down to refresh when patients book new appointments.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: 18,
    overflow: 'hidden',
  },
  heroDecorCircle: {
    position: 'absolute',
    right: -28,
    top: -28,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.8)',
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.3,
  },
  subGreeting: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 3,
    marginBottom: 14,
  },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  statNum: { fontSize: 21, fontWeight: '800', color: '#FFFFFF' },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
    color: 'rgba(255,255,255,0.88)',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: {
    padding: 16,
    paddingTop: 10,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: 8,
    marginBottom: 10,
  },
  emptyBox: { alignItems: 'center', paddingVertical: 52, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 260 },
});
