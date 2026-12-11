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
import { AppointmentCard } from '../../../components/AppointmentCard';
import { OfflineBanner } from '../../../components/OfflineBanner';

export default function DoctorScheduleScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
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
        <Text style={[styles.greeting, { color: colors.text }]}>
          {user?.full_name ?? 'Doctor Schedule'}
        </Text>
        <Text style={[styles.subGreeting, { color: colors.textMuted }]}>
          Review incoming requests, symptom notes, and consultations
        </Text>

        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.warningSoft, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNum, { color: colors.warning }]}>
              {pendingCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.warning }]}>Pending</Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.infoSoft, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNum, { color: colors.info }]}>
              {confirmedCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.info }]}>Confirmed</Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.successSoft, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNum, { color: colors.success }]}>
              {completedCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.success }]}>Completed</Text>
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
    paddingBottom: 6,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  greeting: { fontSize: 21, fontWeight: '800' },
  subGreeting: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  statNum: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, fontWeight: '700', marginTop: 2 },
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
    letterSpacing: 0.6,
    marginTop: 8,
    marginBottom: 8,
  },
  emptyBox: { alignItems: 'center', paddingVertical: 52, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 260 },
});
