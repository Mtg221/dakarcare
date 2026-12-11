import React, { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppointments } from '../../../context/AppointmentsContext';
import { useTheme } from '../../../context/ThemeContext';
import { SeverityBadge } from '../../../components/SeverityBadge';
import { StatusBadge } from '../../../components/StatusBadge';
import { OfflineBanner } from '../../../components/OfflineBanner';
import { getCardShadow, RADIUS } from '../../../lib/tokens';

export default function DoctorPatientsNotesScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const cardShadow = getCardShadow(isDark);
  const { appointments, loading, isOffline, lastSyncedAt, refresh } = useAppointments();

  const withNotes = useMemo(
    () => appointments.filter((a) => a.symptom_snapshot !== null),
    [appointments]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Patient Symptom Notes
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Intake notes attached to your consultations
        </Text>
      </View>

      <FlatList
        data={withNotes}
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
        renderItem={({ item }) => {
          const snap = item.symptom_snapshot!;
          return (
            <Pressable
              onPress={() => router.push(`/appointment/${item.id}`)}
              style={({ pressed }) => [
                styles.card,
                cardShadow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ scale: pressed ? 0.988 : 1 }],
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.patientBlock}>
                  <Text style={[styles.patientName, { color: colors.text }]}>
                    {item.patient_name}
                  </Text>
                  <Text style={[styles.slot, { color: colors.textMuted }]}>
                    {item.slot} · {item.mode.toUpperCase()}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>

              <View
                style={[
                  styles.noteBox,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <View style={styles.noteHeader}>
                  <Text style={[styles.noteTitle, { color: colors.text }]}>
                    {snap.title}
                  </Text>
                  <SeverityBadge severity={snap.severity} />
                </View>
                <Text style={[styles.duration, { color: colors.textMuted }]}>
                  Duration: {snap.duration}
                </Text>
                <Text
                  style={[styles.desc, { color: colors.textMuted }]}
                  numberOfLines={3}
                >
                  {snap.description}
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No attached symptom notes yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              When patients attach symptom notes to bookings, they appear here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 2 },
  listContent: {
    padding: 16,
    paddingTop: 6,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  patientBlock: { flex: 1 },
  patientName: { fontSize: 16, fontWeight: '700' },
  slot: { fontSize: 12, marginTop: 2 },
  noteBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  noteTitle: { flex: 1, fontSize: 14, fontWeight: '700' },
  duration: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  desc: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  emptyBox: { alignItems: 'center', paddingVertical: 56, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 260 },
});
