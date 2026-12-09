import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getSymptomPhotoPublicUrl } from '../lib/supabase';
import type { SymptomNote } from '../lib/types';
import { SeverityBadge } from './SeverityBadge';

interface SymptomCardProps {
  note: SymptomNote;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function SymptomCard({ note, onEdit, onDelete }: SymptomCardProps) {
  const { colors } = useTheme();
  const photoUrl = getSymptomPhotoPublicUrl(note.photo_path);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {note.title}
        </Text>
        <SeverityBadge severity={note.severity} />
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="time-outline" size={13} color={colors.textMuted} />
        <Text style={[styles.metaText, { color: colors.textMuted }]}>
          Duration: {note.duration}
        </Text>
      </View>

      <Text style={[styles.description, { color: colors.textMuted }]}>
        {note.description}
      </Text>

      {photoUrl ? (
        <Image
          source={{ uri: photoUrl }}
          style={[styles.photo, { borderColor: colors.border }]}
          contentFit="cover"
        />
      ) : null}

      {onEdit || onDelete ? (
        <View style={[styles.actions, { borderTopColor: colors.border }]}>
          {onEdit ? (
            <Pressable onPress={onEdit} style={styles.actionBtn} hitSlop={8}>
              <Ionicons name="create-outline" size={16} color={colors.primary} />
              <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable onPress={onDelete} style={styles.actionBtn} hitSlop={8}>
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  description: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
  },
  photo: {
    marginTop: 10,
    width: '100%',
    height: 150,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 18,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
