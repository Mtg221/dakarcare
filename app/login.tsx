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
import { getCardShadow, getElevatedShadow, RADIUS } from '../lib/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { user, signIn } = useAuth();
  const { colors, isDark } = useTheme();
  const cardShadow = getCardShadow(isDark);
  const ctaShadow = getElevatedShadow(isDark);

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

  const isPatientSelected = email === DEMO_ACCOUNTS.patient.email;
  const isDoctorSelected = email === DEMO_ACCOUNTS.doctor.email;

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
          <View
            style={[
              styles.logoOuterRing,
              { backgroundColor: colors.primarySoft, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.logoCircle,
                ctaShadow,
                { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="medkit" size={32} color={colors.primaryText} />
            </View>
          </View>
          <View style={[styles.eyebrowPill, { backgroundColor: colors.primarySoft }]}>
            <View style={[styles.eyebrowDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.eyebrowText, { color: colors.primary }]}>
              DAKAR TELEMEDICINE
            </Text>
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>DakarCare</Text>
          <Text style={[styles.tagline, { color: colors.textMuted }]}>
            Connect with trusted doctors, book consultations, and track symptom notes.
          </Text>
        </View>

        <View
          style={[
            styles.card,
            cardShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Quick Demo Access
          </Text>
          <View style={styles.pillRow}>
            <Pressable
              onPress={() => fillDemo('patient')}
              style={[
                styles.demoPill,
                {
                  backgroundColor: isPatientSelected
                    ? colors.primarySoft
                    : colors.surfaceAlt,
                  borderColor: isPatientSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.pillIconBox,
                  {
                    backgroundColor: isPatientSelected
                      ? colors.primary
                      : colors.surface,
                  },
                ]}
              >
                <Ionicons
                  name="person"
                  size={15}
                  color={isPatientSelected ? colors.primaryText : colors.primary}
                />
              </View>
              <View style={styles.pillTextWrap}>
                <Text style={[styles.pillTitle, { color: colors.text }]} numberOfLines={1}>
                  Patient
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
                  backgroundColor: isDoctorSelected
                    ? colors.primarySoft
                    : colors.surfaceAlt,
                  borderColor: isDoctorSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.pillIconBox,
                  {
                    backgroundColor: isDoctorSelected
                      ? colors.primary
                      : colors.surface,
                  },
                ]}
              >
                <Ionicons
                  name="medical"
                  size={15}
                  color={isDoctorSelected ? colors.primaryText : colors.primary}
                />
              </View>
              <View style={styles.pillTextWrap}>
                <Text style={[styles.pillTitle, { color: colors.text }]} numberOfLines={1}>
                  Doctor
                </Text>
                <Text style={[styles.pillSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {DEMO_ACCOUNTS.doctor.name}
                </Text>
              </View>
            </Pressable>
          </View>

          <Text style={[styles.label, { color: colors.textMuted }]}>Email address</Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@dakarcare.sn"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          <Text style={[styles.label, { color: colors.textMuted }]}>Password</Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ pressed }) => [
              styles.submitBtn,
              ctaShadow,
              {
                backgroundColor: colors.primary,
                opacity: submitting || pressed ? 0.88 : 1,
                transform: [{ scale: pressed ? 0.99 : 1 }],
              },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.primaryText} />
            ) : (
              <>
                <Text style={[styles.submitText, { color: colors.primaryText }]}>
                  Sign In to DakarCare
                </Text>
                <Ionicons name="arrow-forward" size={18} color={colors.primaryText} />
              </>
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
  logoOuterRing: {
    padding: 10,
    borderRadius: 46,
    borderWidth: 1,
    marginBottom: 14,
  },
  logoCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginBottom: 8,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  appName: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  tagline: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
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
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  pillIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillTextWrap: {
    flex: 1,
    flexShrink: 1,
  },
  pillTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  pillSub: {
    fontSize: 11,
    marginTop: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 10,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    padding: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '800',
  },
});
