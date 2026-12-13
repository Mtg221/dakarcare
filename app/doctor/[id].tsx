import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useAppointments } from '../../context/AppointmentsContext';
import { useSymptoms } from '../../context/SymptomsContext';
import { supabase } from '../../lib/supabase';
import { formatXof } from '../../lib/domain';
import { getDoctorPortraitSource } from '../../lib/assets';
import { scheduleAppointmentReminder } from '../../lib/notifications';
import { getCardShadow, getElevatedShadow, RADIUS } from '../../lib/tokens';
import type {
  ConsultationMode,
  Doctor,
  SymptomSeverity,
  SymptomSnapshot,
} from '../../lib/types';

export default function DoctorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, isDark, notificationsEnabled } = useTheme();
  const cardShadow = getCardShadow(isDark);
  const ctaShadow = getElevatedShadow(isDark);
  const { user } = useAuth();
  const { bookedSlots, createAppointment, refresh: refreshAppointments } = useAppointments();
  const { notes } = useSymptoms();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [mode, setMode] = useState<ConsultationMode>('video');
  const [attachMode, setAttachMode] = useState<'none' | 'saved' | 'inline'>('none');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [inlineTitle, setInlineTitle] = useState('');
  const [inlineDuration, setInlineDuration] = useState('1 day');
  const [inlineSeverity, setInlineSeverity] = useState<SymptomSeverity>('mild');
  const [inlineDescription, setInlineDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!id) return;
      setLoading(true);
      const { data } = await supabase
        .from('doctors')
        .select('*')
        .eq('id', id)
        .single();
      if (mounted) {
        setDoctor((data as Doctor) ?? null);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  const takenSlots = useMemo(() => {
    const set = new Set<string>();
    for (const row of bookedSlots) {
      if (row.doctor_id === id) set.add(row.slot);
    }
    return set;
  }, [bookedSlots, id]);

  const handleBook = async () => {
    if (!doctor) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!selectedSlot) {
      Alert.alert('Select a time slot', 'Please pick an available slot first.');
      return;
    }

    let symptomNoteId: string | null = null;
    let symptomSnapshot: SymptomSnapshot | null = null;

    if (attachMode === 'saved' && selectedNoteId) {
      const note = notes.find((n) => n.id === selectedNoteId);
      if (note) {
        symptomNoteId = note.id;
        symptomSnapshot = {
          id: note.id,
          title: note.title,
          severity: note.severity,
          duration: note.duration,
          description: note.description,
          photo_path: note.photo_path,
        };
      }
    } else if (attachMode === 'inline') {
      if (!inlineTitle.trim()) {
        Alert.alert('Symptom title required', 'Enter a short symptom title or choose No symptom note.');
        return;
      }
      symptomSnapshot = {
        title: inlineTitle.trim(),
        severity: inlineSeverity,
        duration: inlineDuration.trim() || 'Today',
        description: inlineDescription.trim() || 'Shared during booking.',
      };
    }

    setSubmitting(true);
    const { appointment, error } = await createAppointment({
      doctor,
      slot: selectedSlot,
      mode,
      symptomNoteId,
      symptomSnapshot,
    });
    setSubmitting(false);

    if (error || !appointment) {
      Alert.alert('Booking unavailable', error ?? 'Could not complete booking.');
      refreshAppointments();
      return;
    }

    if (notificationsEnabled) {
      await scheduleAppointmentReminder(appointment, 5);
    }

    router.replace(`/appointment/${appointment.id}`);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFound, { color: colors.text }]}>Doctor not found.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View
          style={[
            styles.card,
            cardShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.headerRow}>
            {getDoctorPortraitSource(doctor.id, doctor.avatar_url) ? (
              <Image
                source={getDoctorPortraitSource(doctor.id, doctor.avatar_url)!}
                style={[styles.avatarImg, { borderColor: `${doctor.avatar_color}55` }]}
                contentFit="cover"
              />
            ) : (
              <View style={[styles.avatar, { backgroundColor: doctor.avatar_color }]}>
                <Ionicons name="medkit" size={26} color="#FFFFFF" />
              </View>
            )}
            <View style={styles.headerInfo}>
              <Text style={[styles.name, { color: colors.text }]}>{doctor.name}</Text>
              <Text style={[styles.specialty, { color: colors.primary }]}>
                {doctor.specialty}
              </Text>
              <Text style={[styles.clinic, { color: colors.textMuted }]}>
                {doctor.clinic} · {doctor.neighborhood}
              </Text>
            </View>
          </View>

          <Text style={[styles.bio, { color: colors.textMuted }]}>{doctor.bio}</Text>

          <View style={[styles.feeRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              Consultation Fee
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {formatXof(doctor.fee_xof)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.card,
            cardShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            1. Select Consultation Mode
          </Text>
          <View style={styles.modeRow}>
            {(['video', 'audio'] as ConsultationMode[]).map((item) => {
              const active = mode === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setMode(item)}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={item === 'video' ? 'videocam-outline' : 'call-outline'}
                    size={18}
                    color={active ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.modeText,
                      { color: active ? colors.primary : colors.text },
                    ]}
                  >
                    {item === 'video' ? 'Video Call' : 'Audio Call'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 18 }]}>
            2. Pick an Available Time Slot
          </Text>
          <View style={styles.slotGrid}>
            {doctor.available_slots.map((slot) => {
              const isBooked = takenSlots.has(slot);
              const isSelected = selectedSlot === slot && !isBooked;
              return (
                <Pressable
                  key={slot}
                  disabled={isBooked}
                  onPress={() => setSelectedSlot(slot)}
                  style={[
                    styles.slotChip,
                    {
                      backgroundColor: isBooked
                        ? colors.surfaceAlt
                        : isSelected
                        ? colors.primary
                        : colors.surfaceAlt,
                      borderColor: isSelected ? colors.primary : colors.border,
                      opacity: isBooked ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.slotText,
                      {
                        color: isSelected
                          ? colors.primaryText
                          : isBooked
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {slot}
                  </Text>
                  {isBooked ? (
                    <Text style={[styles.bookedTag, { color: colors.danger }]}>
                      Booked
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            cardShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            3. Attach Symptom Note (Optional)
          </Text>
          <View style={styles.attachTabs}>
            {(
              [
                ['none', 'None'],
                ['saved', `Saved (${notes.length})`],
                ['inline', 'Quick Note'],
              ] as const
            ).map(([key, label]) => {
              const active = attachMode === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setAttachMode(key)}
                  style={[
                    styles.attachTab,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.attachTabText,
                      { color: active ? colors.primaryText : colors.textMuted },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {attachMode === 'saved' ? (
            notes.length === 0 ? (
              <Text style={[styles.helperText, { color: colors.textMuted }]}>
                No saved symptom notes yet. Use Quick Note or log one in the Symptoms tab.
              </Text>
            ) : (
              <View style={styles.savedList}>
                {notes.map((n) => {
                  const active = selectedNoteId === n.id;
                  return (
                    <Pressable
                      key={n.id}
                      onPress={() => setSelectedNoteId(n.id)}
                      style={[
                        styles.savedItem,
                        {
                          backgroundColor: active
                            ? colors.primarySoft
                            : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.savedTitle, { color: colors.text }]}>
                        {n.title}
                      </Text>
                      <Text
                        style={[styles.savedSub, { color: colors.textMuted }]}
                        numberOfLines={2}
                      >
                        {n.severity.toUpperCase()} · {n.duration} — {n.description}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )
          ) : null}

          {attachMode === 'inline' ? (
            <View style={styles.inlineForm}>
              <TextInput
                value={inlineTitle}
                onChangeText={setInlineTitle}
                placeholder="Main symptom (e.g., Sore throat)"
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
              <View style={styles.severityRow}>
                {(['mild', 'moderate', 'severe'] as SymptomSeverity[]).map((sev) => {
                  const active = inlineSeverity === sev;
                  return (
                    <Pressable
                      key={sev}
                      onPress={() => setInlineSeverity(sev)}
                      style={[
                        styles.sevChip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sevText,
                          { color: active ? colors.primaryText : colors.textMuted },
                        ]}
                      >
                        {sev}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={inlineDuration}
                onChangeText={setInlineDuration}
                placeholder="Duration (e.g., 2 days)"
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
              <TextInput
                value={inlineDescription}
                onChangeText={setInlineDescription}
                placeholder="Brief details for the doctor..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                style={[
                  styles.input,
                  styles.multiline,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
          ) : null}
        </View>

        {user?.role === 'patient' ? (
          <Pressable
            onPress={handleBook}
            disabled={submitting || !selectedSlot}
            style={({ pressed }) => [
              styles.bookBtn,
              ctaShadow,
              {
                backgroundColor: colors.primary,
                opacity: submitting || !selectedSlot || pressed ? 0.65 : 1,
              },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.primaryText} />
            ) : (
              <Text style={[styles.bookBtnText, { color: colors.primaryText }]}>
                Confirm Booking · {formatXof(doctor.fee_xof)}
              </Text>
            )}
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, fontWeight: '700' },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
  },
  headerInfo: { flex: 1, gap: 2 },
  name: { fontSize: 19, fontWeight: '800' },
  specialty: { fontSize: 14, fontWeight: '700' },
  clinic: { fontSize: 12 },
  bio: { marginTop: 12, fontSize: 13, lineHeight: 20 },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statLabel: { fontSize: 13, fontWeight: '600' },
  statValue: { fontSize: 15, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  modeRow: { flexDirection: 'row', gap: 10 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  modeText: { fontSize: 14, fontWeight: '700' },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: '48%',
    flexGrow: 1,
    alignItems: 'center',
  },
  slotText: { fontSize: 13, fontWeight: '700' },
  bookedTag: { fontSize: 10, fontWeight: '800', marginTop: 2 },
  attachTabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  attachTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  attachTabText: { fontSize: 12, fontWeight: '700' },
  helperText: { fontSize: 13 },
  savedList: { gap: 8 },
  savedItem: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  savedTitle: { fontSize: 14, fontWeight: '700' },
  savedSub: { fontSize: 12, marginTop: 3 },
  inlineForm: { gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  severityRow: { flexDirection: 'row', gap: 8 },
  sevChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  sevText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  bookBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  bookBtnText: { fontSize: 16, fontWeight: '800' },
});
