import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { supabase } from '../lib/supabase';
import { loadCache, saveCache } from '../lib/cache';
import { STORAGE_KEYS, SYMPTOM_PHOTOS_BUCKET } from '../lib/config';
import type { SymptomNote, SymptomSeverity } from '../lib/types';
import { useAuth } from './AuthContext';

export interface SymptomNoteInput {
  title: string;
  severity: SymptomSeverity;
  duration: string;
  description: string;
  localPhotoUri?: string | null;
  removePhoto?: boolean;
}

interface SymptomsState {
  notes: SymptomNote[];
  loading: boolean;
  error: string | null;
  isOffline: boolean;
  lastSyncedAt: string | null;
}

type SymptomsAction =
  | { type: 'LOAD_START' }
  | { type: 'LOAD_SUCCESS'; notes: SymptomNote[]; syncedAt: string }
  | { type: 'LOAD_OFFLINE'; notes: SymptomNote[]; syncedAt: string; error: string }
  | { type: 'LOAD_ERROR'; error: string }
  | { type: 'UPSERT_NOTE'; note: SymptomNote }
  | { type: 'REMOVE_NOTE'; id: string }
  | { type: 'RESET' };

const initialState: SymptomsState = {
  notes: [],
  loading: false,
  error: null,
  isOffline: false,
  lastSyncedAt: null,
};

function symptomsReducer(state: SymptomsState, action: SymptomsAction): SymptomsState {
  switch (action.type) {
    case 'LOAD_START':
      return { ...state, loading: true, error: null };
    case 'LOAD_SUCCESS':
      return {
        notes: action.notes,
        loading: false,
        error: null,
        isOffline: false,
        lastSyncedAt: action.syncedAt,
      };
    case 'LOAD_OFFLINE':
      return {
        notes: action.notes,
        loading: false,
        error: action.error,
        isOffline: true,
        lastSyncedAt: action.syncedAt,
      };
    case 'LOAD_ERROR':
      return { ...state, loading: false, error: action.error };
    case 'UPSERT_NOTE': {
      const exists = state.notes.some((n) => n.id === action.note.id);
      const next = exists
        ? state.notes.map((n) => (n.id === action.note.id ? action.note : n))
        : [action.note, ...state.notes];
      return { ...state, notes: next };
    }
    case 'REMOVE_NOTE':
      return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

interface SymptomsContextValue extends SymptomsState {
  refresh: () => Promise<void>;
  createNote: (input: SymptomNoteInput) => Promise<{ note: SymptomNote | null; error: string | null }>;
  updateNote: (
    id: string,
    input: SymptomNoteInput
  ) => Promise<{ note: SymptomNote | null; error: string | null }>;
  deleteNote: (id: string) => Promise<{ error: string | null }>;
}

const SymptomsContext = createContext<SymptomsContextValue | null>(null);

async function uploadSymptomPhoto(userId: string, localUri: string): Promise<string> {
  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

  const { error } = await supabase.storage
    .from(SYMPTOM_PHOTOS_BUCKET)
    .upload(path, arrayBuffer, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) {
    throw new Error(error.message);
  }
  return path;
}

export function SymptomsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(symptomsReducer, initialState);

  const refresh = useCallback(async () => {
    if (!user || user.role !== 'patient') {
      dispatch({ type: 'RESET' });
      return;
    }

    dispatch({ type: 'LOAD_START' });
    const cacheKey = `${STORAGE_KEYS.SYMPTOMS_CACHE}:${user.id}`;
    try {
      const { data, error } = await supabase
        .from('symptom_notes')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const notes = (data ?? []) as SymptomNote[];
      const syncedAt = await saveCache(cacheKey, notes);
      dispatch({ type: 'LOAD_SUCCESS', notes, syncedAt });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load symptom notes.';
      const cached = await loadCache<SymptomNote[]>(cacheKey);
      if (cached) {
        dispatch({
          type: 'LOAD_OFFLINE',
          notes: cached.data,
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

  const createNote = useCallback(
    async (input: SymptomNoteInput): Promise<{ note: SymptomNote | null; error: string | null }> => {
      if (!user) return { note: null, error: 'You must be signed in.' };
      try {
        let photoPath: string | null = null;
        if (input.localPhotoUri) {
          photoPath = await uploadSymptomPhoto(user.id, input.localPhotoUri);
        }

        const { data, error } = await supabase
          .from('symptom_notes')
          .insert({
            patient_id: user.id,
            title: input.title.trim(),
            severity: input.severity,
            duration: input.duration.trim(),
            description: input.description.trim(),
            photo_path: photoPath,
          })
          .select('*')
          .single();

        if (error || !data) throw error ?? new Error('Could not save symptom note.');

        const note = data as SymptomNote;
        dispatch({ type: 'UPSERT_NOTE', note });
        return { note, error: null };
      } catch (err) {
        return {
          note: null,
          error: err instanceof Error ? err.message : 'Could not save symptom note.',
        };
      }
    },
    [user]
  );

  const updateNote = useCallback(
    async (
      id: string,
      input: SymptomNoteInput
    ): Promise<{ note: SymptomNote | null; error: string | null }> => {
      if (!user) return { note: null, error: 'You must be signed in.' };
      try {
        const existing = state.notes.find((n) => n.id === id);
        const previousPhotoPath = existing?.photo_path ?? null;
        let photoPath: string | null = previousPhotoPath;

        if (input.removePhoto) {
          photoPath = null;
        }
        if (input.localPhotoUri) {
          photoPath = await uploadSymptomPhoto(user.id, input.localPhotoUri);
        }

        const { data, error } = await supabase
          .from('symptom_notes')
          .update({
            title: input.title.trim(),
            severity: input.severity,
            duration: input.duration.trim(),
            description: input.description.trim(),
            photo_path: photoPath,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
          .eq('patient_id', user.id)
          .select('*')
          .single();

        if (error || !data) throw error ?? new Error('Could not update symptom note.');

        // Delete superseded or removed photo object from private storage
        if (previousPhotoPath && previousPhotoPath !== photoPath) {
          supabase.storage
            .from(SYMPTOM_PHOTOS_BUCKET)
            .remove([previousPhotoPath])
            .catch(() => {});
        }

        const note = data as SymptomNote;
        dispatch({ type: 'UPSERT_NOTE', note });
        return { note, error: null };
      } catch (err) {
        return {
          note: null,
          error: err instanceof Error ? err.message : 'Could not update symptom note.',
        };
      }
    },
    [user, state.notes]
  );

  const deleteNote = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      if (!user) return { error: 'You must be signed in.' };
      try {
        const existing = state.notes.find((n) => n.id === id);
        const { error } = await supabase
          .from('symptom_notes')
          .delete()
          .eq('id', id)
          .eq('patient_id', user.id);

        if (error) throw error;
        if (existing?.photo_path) {
          supabase.storage
            .from(SYMPTOM_PHOTOS_BUCKET)
            .remove([existing.photo_path])
            .catch(() => {});
        }
        dispatch({ type: 'REMOVE_NOTE', id });
        return { error: null };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Could not delete symptom note.',
        };
      }
    },
    [user, state.notes]
  );

  return (
    <SymptomsContext.Provider
      value={{
        ...state,
        refresh,
        createNote,
        updateNote,
        deleteNote,
      }}
    >
      {children}
    </SymptomsContext.Provider>
  );
}

export function useSymptoms(): SymptomsContextValue {
  const ctx = useContext(SymptomsContext);
  if (!ctx) throw new Error('useSymptoms must be used inside SymptomsProvider');
  return ctx;
}
