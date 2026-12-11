import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DEMO_ACCOUNTS } from '../lib/config';

export default function LoginScreen() {
  const router = useRouter();
  const { user, signIn } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState<string>(DEMO_ACCOUNTS.patient.email);
  const [password, setPassword] = useState<string>(DEMO_ACCOUNTS.patient.password);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (user.role === 'doctor') {
        router.replace('/(drawer)/(tabs)/doctor-schedule');
      } else {
        router.replace('/(drawer)/(tabs)');
      }
    }
  }, [user, router]);

  const fillDemo = (role: 'patient' | 'doctor') => {
    const account = DEMO_ACCOUNTS[role];
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandHeader}>
          <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
            <Ionicons name="medkit" size={34} color={colors.primaryText} />
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>DakarCare</Text>
          <Text style={[styles.tagline, { color: colors.textMuted }]}>
            Telemedicine Appointments & Symptom Journal
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Quick Demo Accounts
          </Text>
          <View style={styles.pillRow}>
            <Pressable
              onPress={() => fillDemo('patient')}
              style={[
                styles.demoPill,
                {
                  backgroundColor:
                    email === DEMO_ACCOUNTS.patient.email
                      ? colors.primarySoft
                      : colors.surfaceAlt,
                  borderColor:
                    email === DEMO_ACCOUNTS.patient.email
                      ? colors.primary
                      : colors.border,
                },
              ]}
            >
              <Ionicons name="person-outline" size={16} color={colors.primary} />
              <View style={styles.pillTextWrap}>
                <Text style={[styles.pillTitle, { color: colors.text }]} numberOfLines={1}>
                  Demo Patient
                </Text>
                <Text style={[styles.pillSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {DEMO_ACCOUNTS.patient.name}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => fillDemo('doctor')}
              style={[
                styles.demoPill,
                {
                  backgroundColor:
                    email === DEMO_ACCOUNTS.doctor.email
                      ? colors.primarySoft
                      : colors.surfaceAlt,
                  borderColor:
                    email === DEMO_ACCOUNTS.doctor.email
                      ? colors.primary
                      : colors.border,
                },
              ]}
            >
              <Ionicons name="medical-outline" size={16} color={colors.primary} />
              <View style={styles.pillTextWrap}>
                <Text style={[styles.pillTitle, { color: colors.text }]} numberOfLines={1}>
                  Demo Doctor
                </Text>
                <Text style={[styles.pillSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {DEMO_ACCOUNTS.doctor.name}
                </Text>
              </View>
            </Pressable>
          </View>

          <Text style={[styles.label, { color: colors.textMuted }]}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@dakarcare.sn"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <Text style={[styles.label, { color: colors.textMuted }]}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ pressed }) => [
              styles.submitBtn,
              {
                backgroundColor: colors.primary,
                opacity: submitting || pressed ? 0.85 : 1,
              },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.primaryText} />
            ) : (
              <Text style={[styles.submitText, { color: colors.primaryText }]}>
                Sign In
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  demoPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  pillTextWrap: {
    flex: 1,
    flexShrink: 1,
  },
  pillTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  pillSub: {
    fontSize: 11,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  errorBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitText: {
    fontSize: 16,
    fontWeight: '800',
  },
});
