export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const STORAGE_KEYS = {
  THEME: '@dakarcare/theme',
  NOTIFICATIONS_ENABLED: '@dakarcare/notifications_enabled',
  PROFILE_CACHE: '@dakarcare/profile_cache',
  DOCTORS_CACHE: '@dakarcare/doctors_cache',
  APPOINTMENTS_CACHE: '@dakarcare/appointments_cache',
  SYMPTOMS_CACHE: '@dakarcare/symptoms_cache',
} as const;

export const DEMO_ACCOUNTS = {
  patient: {
    label: 'Demo Patient',
    name: 'Awa Diop',
    email: 'awa.diop@patient.sn',
    password: 'Demo1234!',
  },
  doctor: {
    label: 'Demo Doctor',
    name: 'Dr. Moussa Ndiaye',
    email: 'dr.ndiaye@dakarcare.sn',
    password: 'Demo1234!',
  },
  admin: {
    label: 'Demo Admin',
    name: 'Clinic Admin',
    email: 'admin@dakarcare.sn',
    password: 'Admin1234!',
  },
} as const;

export const SPECIALTIES = [
  'All',
  'General Medicine',
  'Pediatrics',
  'Cardiology',
  'Dermatology',
] as const;

export const APP_SCHEME = 'dakarcare';
export const SYMPTOM_PHOTOS_BUCKET = 'symptom-photos';
