import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useAppointments } from '../../context/AppointmentsContext';
import { useTheme } from '../../context/ThemeContext';
import { useSignedPhotoUrl } from '../../hooks/useSignedPhotoUrl';
import { supabase } from '../../lib/supabase';
import { buildDeepLink } from '../../lib/domain';
import { scheduleAppointmentReminder } from '../../lib/notifications';
import { StatusBadge } from '../../components/StatusBadge';
import { SeverityBadge } from '../../components/SeverityBadge';
import { getCardShadow, RADIUS } from '../../lib/tokens';
import type { Appointment } from '../../lib/types';

export default function AppointmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const cardShadow = getCardShadow(isDark);
  const { appointments, cancelAppointment, updateAppointmentStatus } = useAppointments();

  const fromContext = appointments.find((a) => a.id === id) ?? null;
  const [appointment, setAppointment] = useState<Appointment | null>(fromContext);
  const [loading, setLoading] = useState(!fromContext);
  const [doctorNote, setDoctorNote] = useState(fromContext?.doctor_note ?? '');
  const [busy, setBusy] = useState(false);
  const photoUrl = useSignedPhotoUrl(appointment?.symptom_snapshot?.photo_path);

  useEffect(() => {
    if (fromContext) {
      setAppointment(fromContext);
      setDoctorNote(fromContext.doctor_note ?? '');
      setLoading(false);
    }
  }, [fromContext]);

  useEffect(() => {
    if (fromContext || !id) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', id)
        .single();
      if (mounted) {
        const fetched = (data as Appointment) ?? null;
        setAppointment(fetched);
        setDoctorNote(fetched?.doctor_note ?? '');
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [fromContext, id]);

  const handlePatientCancel = async () => {
    if (!appointment) return;
    const execute = async () => {
      setBusy(true);
      const res = await cancelAppointment(appointment.id);
      setBusy(false);
      if (res.error) Alert.alert('Could not cancel', res.error);
    };

    if (Platform.OS === 'web') {
      await execute();
      return;
    }

    Alert.alert(
      'Cancel appointment?',
      'This will release the time slot so other patients can book it.',
      [
        { text: 'Keep Booking', style: 'cancel' },
        { text: 'Cancel Booking', style: 'destructive', onPress: execute },
      ]
    );
  };

  const handleDoctorAction = async (
    nextStatus: 'confirmed' | 'declined' | 'completed'
  ) => {
    if (!appointment) return;
    setBusy(true);
    const res = await updateAppointmentStatus(
      appointment.id,
      nextStatus,
      nextStatus === 'completed' ? doctorNote : undefined
    );
    setBusy(false);
    if (res.error) {
      Alert.alert('Update failed', res.error);
    }
  };

  const handleTestReminder = async () => {
    if (!appointment) return;
    const notifId = await scheduleAppointmentReminder(appointment, 5);
    if (notifId) {
      Alert.alert(
        'Reminder scheduled',
        'A local appointment reminder will fire in 5 seconds.'
      );
    } else {
      Alert.alert(
        'Notifications unavailable',
        'Enable notification permissions on a physical device or simulator to test local reminders.'
      );
    }
  };

  const handleShareDeepLink = async () => {
    if (!appointment) return;
    const url = buildDeepLink('appointment', appointment.id);
    try {
      await Share.share({
        message: `Open DakarCare appointment: ${url}`,
        url,
      });
    } catch {
      Alert.alert('Appointment Deep Link', url);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!appointment) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFound, { color: colors.text }]}>
          Appointment not found or not accessible for this account.
        </Text>
      </View>
    );
  }

  const isDoctor = user?.role === 'doctor';
  const deepLink = buildDeepLink('appointment', appointment.id);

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
            <View style={styles.headerInfo}>
              <Text style={[styles.title, { color: colors.text }]}>
                {isDoctor ? appointment.patient_name : appointment.doctor_name}
              </Text>
              <Text style={[styles.subTitle, { color: colors.primary }]}>
                {appointment.doctor_specialty}
              </Text>
            </View>
            <StatusBadge status={appointment.status} />
          </View>

          <View style={[styles.metaGrid, { borderTopColor: colors.border }]}>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={16} color={colors.primary} />
              <Text style={[styles.metaText, { color: colors.text }]}>
                {appointment.slot}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons
                name={appointment.mode === 'video' ? 'videocam-outline' : 'call-outline'}
                size={16}
                color={colors.primary}
              />
              <Text style={[styles.metaText, { color: colors.text }]}>
                {appointment.mode === 'video'
                  ? 'Video Teleconsultation'
                  : 'Audio Teleconsultation'}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="person-outline" size={16} color={colors.textMuted} />
              <Text style={[styles.metaText, { color: colors.textMuted }]}>
                Patient: {appointment.patient_name} · Doctor: {appointment.doctor_name}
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
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Attached Symptom Note
          </Text>
          {appointment.symptom_snapshot ? (
            <View style={styles.symptomContent}>
              <View style={styles.symptomHeader}>
                <Text style={[styles.symptomTitle, { color: colors.text }]}>
                  {appointment.symptom_snapshot.title}
                </Text>
                <SeverityBadge severity={appointment.symptom_snapshot.severity} />
              </View>
              <Text style={[styles.symptomDuration, { color: colors.textMuted }]}>
                Duration: {appointment.symptom_snapshot.duration}
              </Text>
              <Text style={[styles.symptomDesc, { color: colors.text }]}>
                {appointment.symptom_snapshot.description}
              </Text>
              {photoUrl ? (
                <Image
                  source={{ uri: photoUrl }}
                  style={[styles.photo, { borderColor: colors.border }]}
                  contentFit="cover"
                />
              ) : null}
            </View>
          ) : (
            <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
              No symptom note was attached to this booking.
            </Text>
          )}
        </View>

        {appointment.doctor_note || (isDoctor && appointment.status === 'confirmed') ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Doctor Consultation Note
            </Text>
            {isDoctor && appointment.status === 'confirmed' ? (
              <TextInput
                value={doctorNote}
                onChangeText={setDoctorNote}
                placeholder="Write diagnosis summary, care instructions, or follow-up plan..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={4}
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            ) : (
              <Text style={[styles.doctorNoteText, { color: colors.text }]}>
                {appointment.doctor_note}
              </Text>
            )}
          </View>
        ) : null}

        {isDoctor && appointment.status === 'pending' ? (
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => handleDoctorAction('declined')}
              disabled={busy}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: colors.danger }]}>
                Decline
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleDoctorAction('confirmed')}
              disabled={busy}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: colors.primaryText }]}>
                Confirm Visit
              </Text>
            </Pressable>
          </View>
        ) : null}

        {isDoctor && appointment.status === 'confirmed' ? (
          <Pressable
            onPress={() => handleDoctorAction('completed')}
            disabled={busy}
            style={[
              styles.fullBtn,
              { backgroundColor: colors.success, opacity: busy ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.fullBtnText, { color: '#FFFFFF' }]}>
              Save Note & Mark Completed
            </Text>
          </Pressable>
        ) : null}

        {!isDoctor &&
        (appointment.status === 'pending' || appointment.status === 'confirmed') ? (
          <View style={styles.patientActions}>
            <Pressable
              onPress={handleTestReminder}
              style={[
                styles.outlineBtn,
                { backgroundColor: colors.surface, borderColor: colors.primary },
              ]}
            >
              <Ionicons name="notifications-outline" size={18} color={colors.primary} />
              <Text style={[styles.outlineBtnText, { color: colors.primary }]}>
                Send Reminder (5s Demo)
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePatientCancel}
              disabled={busy}
              style={[
                styles.outlineBtn,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="close-circle-outline" size={18} color={colors.danger} />
              <Text style={[styles.outlineBtnText, { color: colors.danger }]}>
                Cancel Appointment
              </Text>
            </Pressable>
          </View>
        ) : null}

        <Pressable
          onPress={handleShareDeepLink}
          style={[
            styles.deepLinkBox,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Ionicons name="link-outline" size={16} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.deepLinkLabel, { color: colors.textMuted }]}>
              Deep Link (Tap to Share)
            </Text>
            <Text
              style={[styles.deepLinkUrl, { color: colors.text }]}
              numberOfLines={1}
            >
              {deepLink}
            </Text>
          </View>
        </Pressable>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  notFound: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  headerInfo: { flex: 1 },
  title: { fontSize: 19, fontWeight: '800' },
  subTitle: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  metaGrid: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 13, fontWeight: '600', flex: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  symptomContent: { gap: 6 },
  symptomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  symptomTitle: { flex: 1, fontSize: 15, fontWeight: '700' },
  symptomDuration: { fontSize: 12, fontWeight: '600' },
  symptomDesc: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  photo: {
    marginTop: 8,
    width: '100%',
    height: 190,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emptyNote: { fontSize: 13 },
  noteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 96,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  doctorNoteText: { fontSize: 14, lineHeight: 21 },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  actionBtnText: { fontSize: 15, fontWeight: '800' },
  fullBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  fullBtnText: { fontSize: 15, fontWeight: '800' },
  patientActions: { gap: 10 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '700' },
  deepLinkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  deepLinkLabel: { fontSize: 11, fontWeight: '700' },
  deepLinkUrl: { fontSize: 12, fontWeight: '600', marginTop: 1 },
});
