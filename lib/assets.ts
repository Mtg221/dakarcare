import type { ImageSource } from 'expo-image';

export const TELEMEDICINE_HERO: ImageSource = require('../assets/images/telemedicine-hero.jpg');

const DOCTOR_PORTRAITS: Record<string, ImageSource> = {
  '11111111-1111-4111-8111-111111111101': require('../assets/images/dr-ndiaye.jpg'),
};

export function getDoctorPortraitSource(
  doctorId: string,
  avatarUrl?: string | null
): ImageSource | null {
  if (avatarUrl) return { uri: avatarUrl };
  return DOCTOR_PORTRAITS[doctorId] ?? null;
}
