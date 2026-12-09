import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { requestNotificationPermissions } from '../../lib/notifications';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const {
    colors,
    isDark,
    toggleTheme,
    notificationsEnabled,
    setNotificationsEnabled,
  } = useTheme();

  const handleToggleNotifications = async (next: boolean) => {
    if (next) {
      await requestNotificationPermissions();
    }
    setNotificationsEnabled(next);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.accountRow}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Ionicons
              name={user?.role === 'doctor' ? 'medical' : 'person'}
              size={24}
              color={colors.primaryText}
            />
          </View>
          <View style={styles.accountInfo}>
            <Text style={[styles.name, { color: colors.text }]}>
              {user?.full_name ?? 'User'}
            </Text>
            <Text style={[styles.email, { color: colors.textMuted }]}>
              {user?.email}
            </Text>
            <View style={[styles.rolePill, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.roleText, { color: colors.primary }]}>
                {user?.role === 'doctor' ? 'Doctor Account' : 'Patient Account'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
          Preferences
        </Text>

        <View style={styles.row}>
          <View style={styles.rowLabel}>
            <Ionicons name="moon-outline" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Dark Mode</Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                Saved locally with AsyncStorage
              </Text>
            </View>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <View style={styles.rowLabel}>
            <Ionicons name="notifications-outline" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Appointment Reminders
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                Local notifications via expo-notifications
              </Text>
            </View>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
      </View>

      <Pressable
        onPress={handleSignOut}
        style={({ pressed }) => [
          styles.signOutBtn,
          {
            backgroundColor: colors.dangerSoft,
            borderColor: colors.danger,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={[styles.signOutText, { color: colors.danger }]}>
          Sign Out / Switch Demo Role
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
  },
  rolePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 4,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
