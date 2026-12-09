import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { loadCache, saveCache } from '../lib/cache';
import { STORAGE_KEYS } from '../lib/config';
import { filterDoctors } from '../lib/domain';
import type { Doctor } from '../lib/types';

export function useDoctors() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: sbError } = await supabase
        .from('doctors')
        .select('*')
        .order('rating', { ascending: false });

      if (sbError) throw sbError;

      const list = (data ?? []) as Doctor[];
      setDoctors(list);
      setIsOffline(false);
      const syncedAt = await saveCache(STORAGE_KEYS.DOCTORS_CACHE, list);
      setLastSyncedAt(syncedAt);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load doctors.';
      const cached = await loadCache<Doctor[]>(STORAGE_KEYS.DOCTORS_CACHE);
      if (cached) {
        setDoctors(cached.data);
        setLastSyncedAt(cached.syncedAt);
        setIsOffline(true);
        setError(message);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const filteredDoctors = useMemo(
    () => filterDoctors(doctors, query, specialty),
    [doctors, query, specialty]
  );

  return {
    doctors,
    filteredDoctors,
    query,
    setQuery,
    specialty,
    setSpecialty,
    loading,
    error,
    isOffline,
    lastSyncedAt,
    refresh,
  };
}
