import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CachedPayload<T> {
  data: T;
  syncedAt: string;
}

export async function saveCache<T>(key: string, data: T): Promise<string> {
  const syncedAt = new Date().toISOString();
  const payload: CachedPayload<T> = { data, syncedAt };
  try {
    await AsyncStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Cache writes are best-effort
  }
  return syncedAt;
}

export async function loadCache<T>(key: string): Promise<CachedPayload<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as CachedPayload<T>;
  } catch {
    return null;
  }
}

export function formatSyncedTime(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Recently';
  }
}
