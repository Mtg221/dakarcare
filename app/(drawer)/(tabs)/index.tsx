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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { useDoctors } from '../../../hooks/useDoctors';
import { SPECIALTIES } from '../../../lib/config';
import { DoctorCard } from '../../../components/DoctorCard';
import { OfflineBanner } from '../../../components/OfflineBanner';

export default function DoctorsTabScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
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

  if (user?.role === 'doctor') {
    return <Redirect href="/(drawer)/(tabs)/doctor-schedule" />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topSection}>
        <Text style={[styles.greeting, { color: colors.text }]}>
          Hello, {user?.full_name.split(' ')[0] ?? 'Patient'}
        </Text>
        <Text style={[styles.subGreeting, { color: colors.textMuted }]}>
          Find a doctor in Dakar and book a teleconsultation
        </Text>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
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
    paddingBottom: 6,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
  },
  subGreeting: {
    fontSize: 13,
    marginTop: 2,
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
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
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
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
    borderRadius: 12,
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
