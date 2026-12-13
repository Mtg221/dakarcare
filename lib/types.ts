export type UserRole = 'patient' | 'doctor' | 'admin';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  doctor_id: string | null;
  neighborhood: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  clinic: string;
  neighborhood: string;
  fee_xof: number;
  rating: number;
  experience_years: number;
  bio: string;
  avatar_color: string;
  avatar_url?: string | null;
  available_slots: string[];
}

export type SymptomSeverity = 'mild' | 'moderate' | 'severe';

export interface SymptomNote {
  id: string;
  patient_id: string;
  title: string;
  severity: SymptomSeverity;
  duration: string;
  description: string;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface SymptomSnapshot {
  id?: string;
  title: string;
  severity: SymptomSeverity;
  duration: string;
  description: string;
  photo_path?: string | null;
}

export type ConsultationMode = 'video' | 'audio';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'declined';

export interface Appointment {
  id: string;
  doctor_id: string;
  doctor_name: string;
  doctor_specialty: string;
  patient_id: string;
  patient_name: string;
  slot: string;
  mode: ConsultationMode;
  status: AppointmentStatus;
  symptom_note_id: string | null;
  symptom_snapshot: SymptomSnapshot | null;
  doctor_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookedSlotRow {
  appointment_id: string;
  doctor_id: string;
  slot: string;
}

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
}
