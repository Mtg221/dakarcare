import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useAppointments } from '../../../context/AppointmentsContext';
import { useTheme } from '../../../context/ThemeContext';
import { useDoctors } from '../../../hooks/useDoctors';
import { SPECIALTIES } from '../../../lib/config';
import { TELEMEDICINE_HERO } from '../../../lib/assets';
import { getCardShadow, getElevatedShadow, RADIUS } from '../../../lib/tokens';
import { DoctorCard } from '../../../components/DoctorCard';
import { OfflineBanner } from '../../../components/OfflineBanner';

export default function DoctorsTabScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { appointments } = useAppointments();
  const { colors, isDark } = useTheme();
  const cardShadow = getCardShadow(isDark);
  const heroShadow = getElevatedShadow(isDark);
  const {
    filteredDoctors,
    query,
    setQuery,
    specialty,
    setSpecialty,
    loading,
    error,
    isOffline,
    lastSyncedAt,
    refresh,
  } = useDoctors();

  if (user?.role === 'admin') {
    return <Redirect href="/(drawer)/(tabs)/admin-doctors" />;
  }

  if (user?.role === 'doctor') {
    return <Redirect href="/(drawer)/(tabs)/doctor-schedule" />;
  }

  const upcomingCount = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'confirmed'
  ).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topSection}>
        <View
          style={[
            styles.heroCard,
            heroShadow,
            { backgroundColor: colors.primary },
          ]}
        >
          <Image
            source={TELEMEDICINE_HERO}
            style={styles.heroBgImage}
            contentFit="cover"
          />
          <View style={styles.heroOverlay} />
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroEyebrow}>WELCOME BACK</Text>
              <Text style={styles.heroTitle}>
                Hello, {user?.full_name.split(' ')[0] ?? 'Patient'}
              </Text>
              <Text style={styles.heroSub}>
                Book a verified Dakar specialist or log symptoms before your visit.
              </Text>
            </View>
          </View>
          <View style={styles.heroActions}>
            <Pressable
              onPress={() => router.push('/(drawer)/(tabs)/bookings')}
              style={styles.heroPill}
            >
              <Ionicons name="calendar-outline" size={14} color="#FFFFFF" />
              <Text style={styles.heroPillText}>
                {upcomingCount} Upcoming {upcomingCount === 1 ? 'Visit' : 'Visits'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(drawer)/(tabs)/symptoms')}
              style={styles.heroPill}
            >
              <Ionicons name="add-circle-outline" size={14} color="#FFFFFF" />
              <Text style={styles.heroPillText}>Log Symptom</Text>
            </Pressable>
          </View>
        </View>

        <View
          style={[
            styles.searchBox,
            cardShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search doctor, specialty, or clinic..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {SPECIALTIES.map((item) => {
            const active = specialty === item;
            return (
              <Pressable
                key={item}
                onPress={() => setSpecialty(item)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.primaryText : colors.textMuted },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && filteredDoctors.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredDoctors}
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
            <>
              <OfflineBanner
                visible={isOffline}
                lastSyncedAt={lastSyncedAt}
                onRetry={refresh}
              />
              {error && !isOffline ? (
                <View
                  style={[
                    styles.errorBanner,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {error}
                  </Text>
                  <Pressable onPress={refresh}>
                    <Text style={[styles.retryText, { color: colors.danger }]}>
                      Retry
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          }
          renderItem={({ item }) => (
            <DoctorCard
              doctor={item}
              onPress={() => router.push(`/doctor/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={36} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No doctors found
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Try clearing your search or picking another specialty.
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
  topSection: {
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
    marginBottom: 14,
    overflow: 'hidden',
  },
  heroBgImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.32,
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(6, 56, 66, 0.45)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.8)',
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.4,
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  heroPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600' },
  retryText: { fontSize: 13, fontWeight: '800', marginLeft: 10 },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center' },
});
