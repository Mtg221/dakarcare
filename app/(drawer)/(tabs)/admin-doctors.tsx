import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../context/ThemeContext';
import { supabase } from '../../../lib/supabase';
import { formatXof } from '../../../lib/domain';
import { getDoctorPortraitSource } from '../../../lib/assets';
import { getCardShadow, getElevatedShadow, RADIUS } from '../../../lib/tokens';
import type { Doctor } from '../../../lib/types';

const ADMIN_SPECIALTIES = [
  'General Medicine',
  'Pediatrics',
  'Cardiology',
  'Dermatology',
];

interface DoctorWithEmail extends Doctor {
  loginEmail: string | null;
}

export default function AdminDoctorsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const cardShadow = getCardShadow(isDark);
  const heroShadow = getElevatedShadow(isDark);

  const [doctors, setDoctors] = useState<DoctorWithEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  // Create form state
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState(ADMIN_SPECIALTIES[0]);
  const [clinic, setClinic] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [feeXof, setFeeXof] = useState('18000');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const [docsRes, profsRes] = await Promise.all([
        supabase.from('doctors').select('*').order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('doctor_id, email')
          .eq('role', 'doctor'),
      ]);

      const emailByDoctorId = new Map<string, string>();
      for (const p of profsRes.data ?? []) {
        if (p.doctor_id && p.email) {
          emailByDoctorId.set(p.doctor_id as string, p.email as string);
        }
      }

      const list: DoctorWithEmail[] = ((docsRes.data ?? []) as Doctor[]).map((d) => ({
        ...d,
        loginEmail: emailByDoctorId.get(d.id) ?? null,
      }));
      setDoctors(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const openModal = () => {
    setName('');
    setSpecialty(ADMIN_SPECIALTIES[0]);
    setClinic('');
    setNeighborhood('');
    setFeeXof('18000');
    setBio('');
    setEmail('');
    setPassword('');
    setFormError(null);
    setModalVisible(true);
  };

  const handleCreateDoctor = async () => {
    setFormError(null);
    const parsedFee = Number(feeXof);
    if (!name.trim() || !clinic.trim() || !neighborhood.trim() || !email.trim() || !password) {
      setFormError('Please fill in all required doctor profile and credential fields.');
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    if (!Number.isFinite(parsedFee) || parsedFee <= 0) {
      setFormError('Enter a valid positive consultation fee in XOF.');
      return;
    }

    setSaving(true);
    const { data, error } = await supabase.functions.invoke('admin-create-doctor', {
      body: {
        name: name.trim(),
        specialty,
        clinic: clinic.trim(),
        neighborhood: neighborhood.trim(),
        feeXof: parsedFee,
        bio: bio.trim(),
        email: email.trim().toLowerCase(),
        password,
      },
    });
    setSaving(false);

    if (error || data?.error) {
      let msg = data?.error ?? error?.message ?? 'Could not create doctor.';
      if (error && !data?.error) {
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx) {
            const parsed = await ctx.json();
            if (parsed?.error) msg = parsed.error;
          }
        } catch {
          // keep default
        }
      }
      setFormError(String(msg));
      return;
    }

    const createdEmail = email.trim().toLowerCase();
    setModalVisible(false);
    setSuccessBanner(
      `Created ${name.trim()} — Doctor can now sign in with ${createdEmail}.`
    );
    await loadDoctors();
    if (Platform.OS !== 'web') {
      Alert.alert(
        'Doctor Created',
        `${name.trim()} can now sign in with ${createdEmail}.`
      );
    }
  };

  const linkedCount = doctors.filter((d) => d.loginEmail !== null).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerWrap}>
        <View
          style={[
            styles.heroCard,
            heroShadow,
            { backgroundColor: colors.primary },
          ]}
        >
          <View style={styles.heroDecorCircle} />
          <Text style={styles.heroEyebrow}>CLINIC ADMINISTRATION</Text>
          <Text style={styles.heroTitle}>Manage Doctors & Credentials</Text>
          <Text style={styles.heroSub}>
            Create doctor profiles and issue their DakarCare login credentials.
          </Text>

          <View style={styles.heroFooter}>
            <View style={styles.kpiRow}>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiNum}>{doctors.length}</Text>
                <Text style={styles.kpiLabel}>Doctors</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiNum}>{linkedCount}</Text>
                <Text style={styles.kpiLabel}>With Login</Text>
              </View>
            </View>
            <Pressable onPress={openModal} style={styles.newDocBtn}>
              <Ionicons name="add-circle" size={18} color={colors.primary} />
              <Text style={[styles.newDocBtnText, { color: colors.primary }]}>
                New Doctor
              </Text>
            </Pressable>
          </View>
        </View>

        {successBanner ? (
          <View
            style={[
              styles.successBox,
              { backgroundColor: colors.successSoft, borderColor: colors.success },
            ]}
          >
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={[styles.successText, { color: colors.success }]}>
              {successBanner}
            </Text>
            <Pressable onPress={() => setSuccessBanner(null)} hitSlop={8}>
              <Ionicons name="close" size={16} color={colors.success} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {loading && doctors.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={doctors}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadDoctors}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.docCard,
                cardShadow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.docTop}>
                {getDoctorPortraitSource(item.id, item.avatar_url) ? (
                  <Image
                    source={getDoctorPortraitSource(item.id, item.avatar_url)!}
                    style={styles.avatarImg}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={[styles.avatar, { backgroundColor: item.avatar_color }]}
                  >
                    <Ionicons name="medkit" size={20} color="#FFFFFF" />
                  </View>
                )}
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.docName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.docSpec, { color: colors.primary }]}>
                    {item.specialty} · {formatXof(item.fee_xof)}
                  </Text>
                  <Text style={[styles.docClinic, { color: colors.textMuted }]}>
                    {item.clinic} · {item.neighborhood}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.credStrip,
                  {
                    backgroundColor: item.loginEmail
                      ? colors.successSoft
                      : colors.surfaceAlt,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={item.loginEmail ? 'key-outline' : 'person-outline'}
                  size={14}
                  color={item.loginEmail ? colors.success : colors.textMuted}
                />
                <Text
                  style={[
                    styles.credText,
                    { color: item.loginEmail ? colors.success : colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {item.loginEmail
                    ? `Login account: ${item.loginEmail}`
                    : 'Directory listing only (no login credentials)'}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={[styles.modalContainer, { backgroundColor: colors.background }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.border,
                paddingTop: Math.max(insets.top + 8, 16),
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              New Doctor & Credentials
            </Text>
            <Pressable onPress={() => setModalVisible(false)} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <Text style={[styles.groupTitle, { color: colors.primary }]}>
              1. Doctor Profile
            </Text>

            <Text style={[styles.label, { color: colors.textMuted }]}>Full Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Dr. Ousmane Sow"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textMuted }]}>Specialty</Text>
            <View style={styles.chipWrap}>
              {ADMIN_SPECIALTIES.map((spec) => {
                const active = specialty === spec;
                return (
                  <Pressable
                    key={spec}
                    onPress={() => setSpecialty(spec)}
                    style={[
                      styles.specChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.specChipText,
                        { color: active ? colors.primaryText : colors.textMuted },
                      ]}
                    >
                      {spec}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textMuted }]}>Clinic Name</Text>
            <TextInput
              value={clinic}
              onChangeText={setClinic}
              placeholder="e.g., Clinique Pasteur"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Neighborhood
            </Text>
            <TextInput
              value={neighborhood}
              onChangeText={setNeighborhood}
              placeholder="e.g., Point E, Dakar"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Consultation Fee (XOF)
            </Text>
            <TextInput
              value={feeXof}
              onChangeText={setFeeXof}
              keyboardType="numeric"
              placeholder="18000"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Short Bio (optional)
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="Brief clinical focus..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              style={[
                styles.input,
                styles.multiline,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text
              style={[styles.groupTitle, { color: colors.primary, marginTop: 18 }]}
            >
              2. Doctor Login Credentials
            </Text>

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Login Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="dr.sow@dakarcare.sn"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Initial Password
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="At least 8 characters"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            {formError ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                ]}
              >
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {formError}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          <View
            style={[
              styles.modalFooter,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                paddingBottom: Math.max(insets.bottom + 8, 16),
              },
            ]}
          >
            <Pressable
              onPress={() => setModalVisible(false)}
              disabled={saving}
              style={[
                styles.footerBtn,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.footerBtnText, { color: colors.text }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={handleCreateDoctor}
              disabled={saving}
              style={[
                styles.footerBtn,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                  opacity: saving ? 0.65 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color={colors.primaryText} />
              ) : (
                <Text style={[styles.footerBtnText, { color: colors.primaryText }]}>
                  Create Doctor
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: 10,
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
    color: 'rgba(255,255,255,0.82)',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 10,
  },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiBox: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
  },
  kpiNum: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.88)' },
  newDocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  newDocBtnText: { fontSize: 13, fontWeight: '800' },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  successText: { flex: 1, fontSize: 12.5, fontWeight: '700' },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  docCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 15,
    marginBottom: 13,
  },
  docTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  docName: { fontSize: 16, fontWeight: '800' },
  docSpec: { fontSize: 13, fontWeight: '700' },
  docClinic: { fontSize: 12 },
  credStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  credText: { flex: 1, fontSize: 12, fontWeight: '700' },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalCancel: { fontSize: 15, fontWeight: '600' },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalSave: { fontSize: 15, fontWeight: '800' },
  modalBody: {
    padding: 16,
    gap: 6,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  label: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  specChipText: { fontSize: 12, fontWeight: '700' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600' },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnText: { fontSize: 15, fontWeight: '800' },
});
