import React, { useState } from 'react';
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
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSymptoms } from '../../../context/SymptomsContext';
import { useTheme } from '../../../context/ThemeContext';
import { getSignedSymptomPhotoUrl } from '../../../lib/supabase';
import { SymptomCard } from '../../../components/SymptomCard';
import { OfflineBanner } from '../../../components/OfflineBanner';
import type { SymptomNote, SymptomSeverity } from '../../../lib/types';

export default function SymptomsTabScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    notes,
    loading,
    isOffline,
    lastSyncedAt,
    refresh,
    createNote,
    updateNote,
    deleteNote,
  } = useSymptoms();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<SymptomNote | null>(null);
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<SymptomSeverity>('mild');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const openCreateModal = () => {
    setEditingNote(null);
    setTitle('');
    setSeverity('mild');
    setDuration('1 day');
    setDescription('');
    setLocalPhotoUri(null);
    setExistingPhotoUrl(null);
    setRemovePhoto(false);
    setModalVisible(true);
  };

  const openEditModal = (note: SymptomNote) => {
    setEditingNote(note);
    setTitle(note.title);
    setSeverity(note.severity);
    setDuration(note.duration);
    setDescription(note.description);
    setLocalPhotoUri(null);
    setExistingPhotoUrl(null);
    setRemovePhoto(false);
    setModalVisible(true);
    if (note.photo_path) {
      getSignedSymptomPhotoUrl(note.photo_path).then((url) => setExistingPhotoUrl(url));
    }
  };

  const pickPhoto = async (source: 'library' | 'camera') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Camera access is required to take a symptom photo.');
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.5,
          allowsEditing: true,
        });
        if (!result.canceled && result.assets[0]?.uri) {
          setLocalPhotoUri(result.assets[0].uri);
          setRemovePhoto(false);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Photo library access is required to attach a photo.');
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.5,
          allowsEditing: true,
        });
        if (!result.canceled && result.assets[0]?.uri) {
          setLocalPhotoUri(result.assets[0].uri);
          setRemovePhoto(false);
        }
      }
    } catch {
      Alert.alert('Photo unavailable', 'Could not open image picker on this device.');
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing details', 'Please enter a symptom title and description.');
      return;
    }

    setSaving(true);
    const payload = {
      title,
      severity,
      duration: duration.trim() || 'Today',
      description,
      localPhotoUri,
      removePhoto,
    };

    const res = editingNote
      ? await updateNote(editingNote.id, payload)
      : await createNote(payload);
    setSaving(false);

    if (res.error) {
      Alert.alert('Could not save', res.error);
      return;
    }
    setModalVisible(false);
  };

  const confirmDelete = (note: SymptomNote) => {
    const runDelete = async () => {
      const res = await deleteNote(note.id);
      if (res.error) {
        Alert.alert('Could not delete', res.error);
      }
    };

    if (Platform.OS === 'web') {
      runDelete();
      return;
    }
    Alert.alert(
      'Delete symptom note?',
      'Already-booked appointments keep their intake snapshot.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            runDelete();
          },
        },
      ]
    );
  };

  const previewUri = localPhotoUri ?? (!removePhoto ? existingPhotoUrl : null);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.topBar, styles.centered]}>
        <View style={styles.headingWrap}>
          <Text style={[styles.heading, { color: colors.text }]}>Symptom Journal</Text>
          <Text style={[styles.subHeading, { color: colors.textMuted }]}>
            Log symptoms to share with your doctor during booking
          </Text>
        </View>
        <Pressable
          onPress={openCreateModal}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="add" size={18} color={colors.primaryText} />
          <Text style={[styles.addBtnText, { color: colors.primaryText }]}>New Note</Text>
        </Pressable>
      </View>

      <FlatList
        data={notes}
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
        renderItem={({ item }) => (
          <SymptomCard
            note={item}
            onEdit={() => openEditModal(item)}
            onDelete={() => confirmDelete(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No symptom notes yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Tap "New Note" to record symptoms, severity, and an optional photo.
            </Text>
          </View>
        }
      />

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
              {editingNote ? 'Edit Symptom Note' : 'New Symptom Note'}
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
            <Text style={[styles.label, { color: colors.textMuted }]}>Symptom Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Persistent headache & mild fever"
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

            <Text style={[styles.label, { color: colors.textMuted }]}>Severity</Text>
            <View style={styles.sevRow}>
              {(['mild', 'moderate', 'severe'] as SymptomSeverity[]).map((sev) => {
                const active = severity === sev;
                return (
                  <Pressable
                    key={sev}
                    onPress={() => setSeverity(sev)}
                    style={[
                      styles.sevBtn,
                      {
                        backgroundColor: active ? colors.primary : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sevBtnText,
                        { color: active ? colors.primaryText : colors.textMuted },
                      ]}
                    >
                      {sev}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Duration / Onset
            </Text>
            <TextInput
              value={duration}
              onChangeText={setDuration}
              placeholder="e.g., 2 days"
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

            <Text style={[styles.label, { color: colors.textMuted }]}>Details</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Describe what you feel, triggers, temperature, etc."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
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

            <Text style={[styles.label, { color: colors.textMuted }]}>
              Photo Attachment (Optional)
            </Text>
            <View style={styles.photoBtnRow}>
              <Pressable
                onPress={() => pickPhoto('library')}
                style={[
                  styles.photoBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="images-outline" size={18} color={colors.primary} />
                <Text style={[styles.photoBtnText, { color: colors.text }]}>
                  Photo Library
                </Text>
              </Pressable>
              {Platform.OS !== 'web' ? (
                <Pressable
                  onPress={() => pickPhoto('camera')}
                  style={[
                    styles.photoBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="camera-outline" size={18} color={colors.primary} />
                  <Text style={[styles.photoBtnText, { color: colors.text }]}>
                    Take Photo
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {previewUri ? (
              <View style={styles.previewWrap}>
                <Image
                  source={{ uri: previewUri }}
                  style={[styles.previewImg, { borderColor: colors.border }]}
                  contentFit="cover"
                />
                <Pressable
                  onPress={() => {
                    setLocalPhotoUri(null);
                    setRemovePhoto(true);
                  }}
                  style={[styles.removePhotoBtn, { backgroundColor: colors.dangerSoft }]}
                >
                  <Ionicons name="close-circle" size={16} color={colors.danger} />
                  <Text style={[styles.removePhotoText, { color: colors.danger }]}>
                    Remove Photo
                  </Text>
                </Pressable>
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
              <Text style={[styles.footerBtnText, { color: colors.text }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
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
                <ActivityIndicator size="small" color={colors.primaryText} />
              ) : (
                <Text style={[styles.footerBtnText, { color: colors.primaryText }]}>
                  {editingNote ? 'Save Changes' : 'Save Note'}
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
  centered: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 12,
  },
  headingWrap: {
    flex: 1,
    flexShrink: 1,
  },
  heading: { fontSize: 20, fontWeight: '800' },
  subHeading: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 13, fontWeight: '700' },
  listContent: {
    padding: 16,
    paddingTop: 6,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  emptyBox: { alignItems: 'center', paddingVertical: 56, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 260 },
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
  label: { fontSize: 12, fontWeight: '700', marginTop: 10, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  multiline: { minHeight: 92, textAlignVertical: 'top' },
  sevRow: { flexDirection: 'row', gap: 8 },
  sevBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  sevBtnText: { fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  photoBtnRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  photoBtnText: { fontSize: 13, fontWeight: '700' },
  previewWrap: { marginTop: 12, gap: 8 },
  previewImg: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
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
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnText: { fontSize: 15, fontWeight: '800' },
  removePhotoText: { fontSize: 13, fontWeight: '700' },
});
