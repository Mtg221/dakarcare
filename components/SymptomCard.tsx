import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getSymptomPhotoPublicUrl } from '../lib/supabase';
import { getCardShadow, RADIUS } from '../lib/tokens';
import type { SymptomNote } from '../lib/types';
import { SeverityBadge } from './SeverityBadge';

interface SymptomCardProps {
  note: SymptomNote;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function SymptomCard({ note, onEdit, onDelete }: SymptomCardProps) {
  const { colors, isDark } = useTheme();
  const shadow = getCardShadow(isDark);
  const photoUrl = getSymptomPhotoPublicUrl(note.photo_path);

  const severityAccent = {
    mild: colors.success,
    moderate: colors.warning,
    severe: colors.danger,
  }[note.severity];

  return (
    <View
      style={[
        styles.card,
        shadow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: severityAccent,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {note.title}
        </Text>
        <SeverityBadge severity={note.severity} />
      </View>

      <View style={[styles.durationPill, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="time-outline" size={13} color={colors.primary} />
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
            <Pressable
              onPress={onEdit}
              style={[styles.actionBtn, { backgroundColor: colors.primarySoft }]}
              hitSlop={8}
            >
              <Ionicons name="create-outline" size={15} color={colors.primary} />
              <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable
              onPress={onDelete}
              style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
              hitSlop={8}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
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
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 15,
    marginBottom: 13,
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
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  description: {
    marginTop: 10,
    fontSize: 13.5,
    lineHeight: 20,
  },
  photo: {
    marginTop: 12,
    width: '100%',
    height: 165,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
