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
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DEMO_ACCOUNTS } from '../lib/config';
import { TELEMEDICINE_HERO } from '../lib/assets';
import { getCardShadow, getElevatedShadow, RADIUS } from '../lib/tokens';

type AuthMode = 'signin' | 'signup';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, signIn, signUpPatient } = useAuth();
  const { colors, isDark } = useTheme();
  const cardShadow = getCardShadow(isDark);
  const ctaShadow = getElevatedShadow(isDark);

  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [email, setEmail] = useState<string>(DEMO_ACCOUNTS.patient.email);
  const [password, setPassword] = useState<string>(DEMO_ACCOUNTS.patient.password);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        router.replace('/(drawer)/(tabs)/admin-doctors');
      } else if (user.role === 'doctor') {
        router.replace('/(drawer)/(tabs)/doctor-schedule');
      } else {
        router.replace('/(drawer)/(tabs)');
      }
    }
  }, [user, router]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    if (next === 'signup') {
      setEmail('');
      setPassword('');
    } else if (!email) {
      setEmail(DEMO_ACCOUNTS.patient.email);
      setPassword(DEMO_ACCOUNTS.patient.password);
    }
  };

  const fillDemo = (role: 'patient' | 'doctor' | 'admin') => {
    const account = DEMO_ACCOUNTS[role];
    setMode('signin');
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    const result =
      mode === 'signup'
        ? await signUpPatient({ fullName, email, password, neighborhood })
        : await signIn(email, password);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 12, 24),
            paddingBottom: Math.max(insets.bottom + 120, 140),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandHeader}>
          <View
            style={[
              styles.heroBannerWrap,
              cardShadow,
              { borderColor: colors.border },
            ]}
          >
            <Image
              source={TELEMEDICINE_HERO}
              style={styles.heroBannerImg}
              contentFit="cover"
            />
            <View style={styles.heroBannerOverlay} />
            <View style={styles.heroBannerContent}>
              <View style={styles.eyebrowPillLight}>
                <View style={[styles.eyebrowDot, { backgroundColor: '#34D399' }]} />
                <Text style={styles.eyebrowTextLight}>DAKAR TELEMEDICINE</Text>
              </View>
              <Text style={styles.appNameLight}>DakarCare</Text>
              <Text style={styles.taglineLight}>
                Trusted doctors, seamless bookings & symptom care
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.card,
            cardShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.modeSwitcher,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => switchMode('signin')}
              style={[
                styles.modeBtn,
                mode === 'signin' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  { color: mode === 'signin' ? colors.primaryText : colors.textMuted },
                ]}
              >
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchMode('signup')}
              style={[
                styles.modeBtn,
                mode === 'signup' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  { color: mode === 'signup' ? colors.primaryText : colors.textMuted },
                ]}
              >
                Patient Sign Up
              </Text>
            </Pressable>
          </View>

          {mode === 'signin' ? (
            <>
              <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
                Quick Demo Access
              </Text>
              <View style={styles.pillRow}>
                {(
                  [
                    { key: 'patient', title: 'Patient', icon: 'person' },
                    { key: 'doctor', title: 'Doctor', icon: 'medical' },
                    { key: 'admin', title: 'Admin', icon: 'shield-checkmark' },
                  ] as const
                ).map((item) => {
                  const account = DEMO_ACCOUNTS[item.key];
                  const active = email === account.email;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => fillDemo(item.key)}
                      style={[
                        styles.demoPill,
                        {
                          backgroundColor: active
                            ? colors.primarySoft
                            : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.pillIconBox,
                          {
                            backgroundColor: active ? colors.primary : colors.surface,
                          },
                        ]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={14}
                          color={active ? colors.primaryText : colors.primary}
                        />
                      </View>
                      <Text
                        style={[styles.pillTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : (
            <View
              style={[
                styles.infoNote,
                { backgroundColor: colors.primarySoft, borderColor: colors.border },
              ]}
            >
              <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
              <Text style={[styles.infoNoteText, { color: colors.primary }]}>
                Patient registration only. Doctor accounts are created by the Clinic Admin.
              </Text>
            </View>
          )}

          {mode === 'signup' ? (
            <>
              <Text style={[styles.label, { color: colors.textMuted }]}>Full name</Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons name="person-outline" size={18} color={colors.textMuted} />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g., Aminata Diallo"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              <Text style={[styles.label, { color: colors.textMuted }]}>
                Neighborhood (optional)
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons name="location-outline" size={18} color={colors.textMuted} />
                <TextInput
                  value={neighborhood}
                  onChangeText={setNeighborhood}
                  placeholder="e.g., Almadies, Dakar"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </>
          ) : null}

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
              placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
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
                  {mode === 'signup' ? 'Create Patient Account' : 'Sign In to DakarCare'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={colors.primaryText} />
              </>
            )}
          </Pressable>

          {mode === 'signin' ? (
            <Text style={[styles.footerHint, { color: colors.textMuted }]}>
              Doctors sign in only using credentials issued by Clinic Admin.
            </Text>
          ) : null}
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
    marginBottom: 16,
  },
  heroBannerWrap: {
    width: '100%',
    height: 152,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'flex-end',
  },
  heroBannerImg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  heroBannerOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(6, 46, 56, 0.56)',
  },
  heroBannerContent: {
    padding: 18,
  },
  eyebrowPillLight: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginBottom: 8,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowTextLight: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#FFFFFF',
  },
  appNameLight: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: '#FFFFFF',
  },
  taglineLight: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
    color: 'rgba(255,255,255,0.9)',
  },
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: 18,
  },
  modeSwitcher: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: 16,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  demoPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  pillIconBox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
    marginTop: 9,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 10,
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
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  submitText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  footerHint: {
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 16,
  },
});
