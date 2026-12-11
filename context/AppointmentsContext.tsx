import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { supabase } from '../lib/supabase';
import { loadCache, saveCache } from '../lib/cache';
import { STORAGE_KEYS } from '../lib/config';
import { isDoubleBookingError } from '../lib/domain';
import { sendRemoteAppointmentPush } from '../lib/notifications';
import type {
  Appointment,
  AppointmentStatus,
  BookedSlotRow,
  ConsultationMode,
  Doctor,
  SymptomSnapshot,
} from '../lib/types';
import { useAuth } from './AuthContext';

export interface CreateAppointmentInput {
  doctor: Doctor;
  slot: string;
  mode: ConsultationMode;
  symptomNoteId?: string | null;
  symptomSnapshot?: SymptomSnapshot | null;
}

interface AppointmentsState {
  appointments: Appointment[];
  bookedSlots: BookedSlotRow[];
  loading: boolean;
  error: string | null;
  isOffline: boolean;
  lastSyncedAt: string | null;
}

type AppointmentsAction =
  | { type: 'LOAD_START' }
  | {
      type: 'LOAD_SUCCESS';
      appointments: Appointment[];
      bookedSlots: BookedSlotRow[];
      syncedAt: string;
    }
  | {
      type: 'LOAD_OFFLINE';
      appointments: Appointment[];
      syncedAt: string;
      error: string;
    }
  | { type: 'LOAD_ERROR'; error: string }
  | { type: 'UPSERT_APPOINTMENT'; appointment: Appointment }
  | { type: 'RESET' };

const initialState: AppointmentsState = {
  appointments: [],
  bookedSlots: [],
  loading: false,
  error: null,
  isOffline: false,
  lastSyncedAt: null,
};

function appointmentsReducer(
  state: AppointmentsState,
  action: AppointmentsAction
): AppointmentsState {
  switch (action.type) {
    case 'LOAD_START':
      return { ...state, loading: true, error: null };
    case 'LOAD_SUCCESS':
      return {
        appointments: action.appointments,
        bookedSlots: action.bookedSlots,
        loading: false,
        error: null,
        isOffline: false,
        lastSyncedAt: action.syncedAt,
      };
    case 'LOAD_OFFLINE':
      return {
        ...state,
        appointments: action.appointments,
        loading: false,
        error: action.error,
        isOffline: true,
        lastSyncedAt: action.syncedAt,
      };
    case 'LOAD_ERROR':
      return { ...state, loading: false, error: action.error };
    case 'UPSERT_APPOINTMENT': {
      const exists = state.appointments.some((a) => a.id === action.appointment.id);
      const nextAppointments = exists
        ? state.appointments.map((a) =>
            a.id === action.appointment.id ? action.appointment : a
          )
        : [action.appointment, ...state.appointments];

      const isActive =
        action.appointment.status === 'pending' ||
        action.appointment.status === 'confirmed';
      const filteredSlots = state.bookedSlots.filter(
        (s) => s.appointment_id !== action.appointment.id
      );
      const nextBookedSlots = isActive
        ? [
            ...filteredSlots,
            {
              appointment_id: action.appointment.id,
              doctor_id: action.appointment.doctor_id,
              slot: action.appointment.slot,
            },
          ]
        : filteredSlots;

      return {
        ...state,
        appointments: nextAppointments,
        bookedSlots: nextBookedSlots,
      };
    }
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

interface AppointmentsContextValue extends AppointmentsState {
  refresh: () => Promise<void>;
  createAppointment: (
    input: CreateAppointmentInput
  ) => Promise<{ appointment: Appointment | null; error: string | null }>;
  cancelAppointment: (id: string) => Promise<{ error: string | null }>;
  updateAppointmentStatus: (
    id: string,
    status: Extract<AppointmentStatus, 'confirmed' | 'declined' | 'completed'>,
    doctorNote?: string
  ) => Promise<{ error: string | null }>;
}

const AppointmentsContext = createContext<AppointmentsContextValue | null>(null);

export function AppointmentsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(appointmentsReducer, initialState);

  const refresh = useCallback(async () => {
    if (!user) {
      dispatch({ type: 'RESET' });
      return;
    }

    dispatch({ type: 'LOAD_START' });
    const cacheKey = `${STORAGE_KEYS.APPOINTMENTS_CACHE}:${user.id}`;
    try {
      const [apptsRes, slotsRes] = await Promise.all([
        supabase
          .from('appointments')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('doctor_booked_slots').select('appointment_id, doctor_id, slot'),
      ]);

      if (apptsRes.error) throw apptsRes.error;
      if (slotsRes.error) throw slotsRes.error;

      const appointments = (apptsRes.data ?? []) as Appointment[];
      const bookedSlots = (slotsRes.data ?? []) as BookedSlotRow[];
      const syncedAt = await saveCache(cacheKey, appointments);
      dispatch({ type: 'LOAD_SUCCESS', appointments, bookedSlots, syncedAt });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load appointments.';
      const cached = await loadCache<Appointment[]>(cacheKey);
      if (cached) {
        dispatch({
          type: 'LOAD_OFFLINE',
          appointments: cached.data,
          syncedAt: cached.syncedAt,
          error: message,
        });
      } else {
        dispatch({ type: 'LOAD_ERROR', error: message });
      }
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createAppointment = useCallback(
    async (
      input: CreateAppointmentInput
    ): Promise<{ appointment: Appointment | null; error: string | null }> => {
      if (!user) return { appointment: null, error: 'You must be signed in.' };
      try {
        const { data, error } = await supabase
          .from('appointments')
          .insert({
            doctor_id: input.doctor.id,
            doctor_name: input.doctor.name,
            doctor_specialty: input.doctor.specialty,
            patient_id: user.id,
            patient_name: user.full_name,
            slot: input.slot,
            mode: input.mode,
            status: 'pending',
            symptom_note_id: input.symptomNoteId ?? null,
            symptom_snapshot: input.symptomSnapshot ?? null,
          })
          .select('*')
          .single();

        if (error || !data) {
          if (isDoubleBookingError(error)) {
            return {
              appointment: null,
              error: 'This time slot was just booked. Please pick another slot.',
            };
          }
          throw error ?? new Error('Could not create appointment.');
        }

        const appointment = data as Appointment;
        dispatch({ type: 'UPSERT_APPOINTMENT', appointment });
        sendRemoteAppointmentPush({
          appointmentId: appointment.id,
          title: 'New Appointment Request',
          body: `${appointment.patient_name} requested ${appointment.slot} (${appointment.mode.toUpperCase()}).`,
        }).catch(() => {});
        return { appointment, error: null };
      } catch (err) {
        if (isDoubleBookingError(err)) {
          return {
            appointment: null,
            error: 'This time slot was just booked. Please pick another slot.',
          };
        }
        return {
          appointment: null,
          error: err instanceof Error ? err.message : 'Could not create appointment.',
        };
      }
    },
    [user]
  );

  const cancelAppointment = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      try {
        const { data, error } = await supabase
          .from('appointments')
          .update({
            status: 'cancelled',
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
          .select('*')
          .single();

        if (error || !data) throw error ?? new Error('Could not cancel appointment.');
        dispatch({ type: 'UPSERT_APPOINTMENT', appointment: data as Appointment });
        return { error: null };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Could not cancel appointment.',
        };
      }
    },
    []
  );

  const updateAppointmentStatus = useCallback(
    async (
      id: string,
      status: Extract<AppointmentStatus, 'confirmed' | 'declined' | 'completed'>,
      doctorNote?: string
    ): Promise<{ error: string | null }> => {
      try {
        const payload: Record<string, unknown> = {
          status,
          updated_at: new Date().toISOString(),
        };
        if (typeof doctorNote === 'string') {
          payload.doctor_note = doctorNote.trim() || null;
        }

        const { data, error } = await supabase
          .from('appointments')
          .update(payload)
          .eq('id', id)
          .select('*')
          .single();

        if (error || !data) throw error ?? new Error('Could not update appointment.');
        const updated = data as Appointment;
        dispatch({ type: 'UPSERT_APPOINTMENT', appointment: updated });
        sendRemoteAppointmentPush({
          appointmentId: updated.id,
          title: `Appointment ${status.charAt(0).toUpperCase()}${status.slice(1)}`,
          body: `${updated.doctor_name} marked your ${updated.slot} visit as ${status}.`,
        }).catch(() => {});
        return { error: null };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Could not update appointment.',
        };
      }
    },
    []
  );

  return (
    <AppointmentsContext.Provider
      value={{
        ...state,
        refresh,
        createAppointment,
        cancelAppointment,
        updateAppointmentStatus,
      }}
    >
      {children}
    </AppointmentsContext.Provider>
  );
}

export function useAppointments(): AppointmentsContextValue {
  const ctx = useContext(AppointmentsContext);
  if (!ctx) throw new Error('useAppointments must be used inside AppointmentsProvider');
  return ctx;
}
