import type { Appointment, Doctor } from './types';

export function filterDoctors(
  doctors: Doctor[],
  query: string,
  specialty: string
): Doctor[] {
  const normalizedQuery = query.trim().toLowerCase();
  return doctors.filter((doc) => {
    const matchesSpecialty = specialty === 'All' || doc.specialty === specialty;
    if (!matchesSpecialty) return false;
    if (!normalizedQuery) return true;
    const haystack = `${doc.name} ${doc.specialty} ${doc.clinic} ${doc.neighborhood}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function getBookedSlotsForDoctor(
  appointments: Pick<Appointment, 'doctor_id' | 'slot' | 'status'>[],
  doctorId: string
): Set<string> {
  const booked = new Set<string>();
  for (const appt of appointments) {
    if (
      appt.doctor_id === doctorId &&
      (appt.status === 'pending' || appt.status === 'confirmed')
    ) {
      booked.add(appt.slot);
    }
  }
  return booked;
}

export interface AppointmentSection<T = Appointment> {
  title: string;
  data: T[];
}

export function groupPatientAppointments<T extends Pick<Appointment, 'status'>>(
  appointments: T[]
): AppointmentSection<T>[] {
  const upcoming = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'confirmed'
  );
  const past = appointments.filter(
    (a) => a.status !== 'pending' && a.status !== 'confirmed'
  );
  const sections: AppointmentSection<T>[] = [];
  if (upcoming.length > 0) sections.push({ title: 'Upcoming', data: upcoming });
  if (past.length > 0) sections.push({ title: 'Past', data: past });
  return sections;
}

export function groupDoctorAppointments<T extends Pick<Appointment, 'status'>>(
  appointments: T[]
): AppointmentSection<T>[] {
  const pending = appointments.filter((a) => a.status === 'pending');
  const confirmed = appointments.filter((a) => a.status === 'confirmed');
  const closed = appointments.filter(
    (a) => a.status !== 'pending' && a.status !== 'confirmed'
  );
  const sections: AppointmentSection<T>[] = [];
  if (pending.length > 0) sections.push({ title: 'Pending Requests', data: pending });
  if (confirmed.length > 0) sections.push({ title: 'Confirmed', data: confirmed });
  if (closed.length > 0) sections.push({ title: 'Completed & Closed', data: closed });
  return sections;
}

export function isDoubleBookingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  if (err.code === '23505') return true;
  if (
    typeof err.message === 'string' &&
    err.message.toLowerCase().includes('appointments_active_slot_idx')
  ) {
    return true;
  }
  return false;
}

export function formatXof(amount: number): string {
  const grouped = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped} XOF`;
}

export function buildDeepLink(kind: 'doctor' | 'appointment', id: string): string {
  return `dakarcare://${kind}/${id}`;
}
