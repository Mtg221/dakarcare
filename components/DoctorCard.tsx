import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { formatXof } from '../lib/domain';
import { getDoctorPortraitSource } from '../lib/assets';
import { getCardShadow, RADIUS } from '../lib/tokens';
import type { Doctor } from '../lib/types';

interface DoctorCardProps {
  doctor: Doctor;
  onPress: () => void;
}

function getInitials(name: string): string {
  const parts = name.replace(/^Dr\.\s*/i, '').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function DoctorCard({ doctor, onPress }: DoctorCardProps) {
  const { colors, isDark } = useTheme();
  const shadow = getCardShadow(isDark);
  const portrait = getDoctorPortraitSource(doctor.id, doctor.avatar_url);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        shadow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          transform: [{ scale: pressed ? 0.988 : 1 }],
        },
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.avatarHalo, { borderColor: `${doctor.avatar_color}40` }]}>
          {portrait ? (
            <Image source={portrait} style={styles.avatarImg} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, { backgroundColor: doctor.avatar_color }]}>
              <Text style={styles.avatarText}>{getInitials(doctor.name)}</Text>
            </View>
          )}
        </View>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {doctor.name}
            </Text>
          </View>

          <View style={styles.badgeRow}>
            <View style={[styles.specialtyPill, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.specialty, { color: colors.primary }]}>
                {doctor.specialty}
              </Text>
            </View>
            <View style={[styles.slotsPill, { backgroundColor: colors.successSoft }]}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={[styles.slotsText, { color: colors.success }]}>
                {doctor.available_slots.length} slots
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={13} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
              {doctor.clinic} · {doctor.neighborhood}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View>
          <Text style={[styles.feeLabel, { color: colors.textMuted }]}>
            Consultation fee
          </Text>
          <Text style={[styles.fee, { color: colors.text }]}>
            {formatXof(doctor.fee_xof)}
          </Text>
        </View>
        <View style={[styles.bookChip, { backgroundColor: colors.primary }]}>
          <Text style={[styles.bookChipText, { color: colors.primaryText }]}>Book</Text>
          <Ionicons name="arrow-forward" size={14} color={colors.primaryText} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarHalo: {
    padding: 3,
    borderRadius: 32,
    borderWidth: 2,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  info: {
    flex: 1,
    gap: 5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  specialtyPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  specialty: {
    fontSize: 11,
    fontWeight: '700',
  },
  slotsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  slotsText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  feeLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  fee: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 1,
  },
  bookChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  bookChipText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
