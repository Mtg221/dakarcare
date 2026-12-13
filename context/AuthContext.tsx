import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { loadCache, saveCache } from '../lib/cache';
import { STORAGE_KEYS } from '../lib/config';
import type { UserProfile } from '../lib/types';

export interface PatientSignUpInput {
  fullName: string;
  email: string;
  password: string;
  neighborhood?: string;
}

interface AuthContextValue {
  session: Session | null;
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpPatient: (input: PatientSignUpInput) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, doctor_id, neighborhood')
      .eq('id', userId)
      .single();

    if (!error && data) {
      const profile = data as UserProfile;
      setUser(profile);
      await saveCache(STORAGE_KEYS.PROFILE_CACHE, profile);
      return;
    }

    const cached = await loadCache<UserProfile>(STORAGE_KEYS.PROFILE_CACHE);
    if (cached && cached.data.id === userId) {
      setUser(cached.data);
    } else {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session);
        if (data.session?.user?.id) {
          await loadProfile(data.session.user.id);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user?.id) {
        loadProfile(nextSession.user.id).catch(() => {});
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !password) {
        return { error: 'Please enter both email and password.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.user) {
        return { error: error?.message ?? 'Unable to sign in. Check your credentials.' };
      }

      await loadProfile(data.user.id);
      return { error: null };
    },
    [loadProfile]
  );

  const signUpPatient = useCallback(
    async (input: PatientSignUpInput): Promise<{ error: string | null }> => {
      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();
      const password = input.password;
      const neighborhood = input.neighborhood?.trim() || 'Dakar';

      if (!fullName || !email || !password) {
        return { error: 'Please fill in your full name, email, and password.' };
      }
      if (password.length < 8) {
        return { error: 'Password must be at least 8 characters.' };
      }

      const { data, error } = await supabase.functions.invoke('register-patient', {
        body: { fullName, email, password, neighborhood },
      });

      if (error) {
        // Extract server error message when Edge Function returns non-2xx
        let msg = error.message;
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx) {
            const parsed = await ctx.json();
            if (parsed?.error) msg = parsed.error;
          }
        } catch {
          // keep default message
        }
        return { error: msg || 'Unable to create account.' };
      }

      if (data?.error) {
        return { error: String(data.error) };
      }

      return signIn(email, password);
    },
    [signIn]
  );

  const signOut = useCallback(async () => {
    const currentUserId = user?.id;
    if (currentUserId) {
      // Remove device push token and wipe cached PHI from local storage on sign-out
      await supabase
        .from('push_tokens')
        .delete()
        .eq('user_id', currentUserId)
        .then(() => {}, () => {});
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.PROFILE_CACHE,
        `${STORAGE_KEYS.SYMPTOMS_CACHE}:${currentUserId}`,
        `${STORAGE_KEYS.APPOINTMENTS_CACHE}:${currentUserId}`,
      ]).catch(() => {});
    }
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
  }, [user]);

  return (
    <AuthContext.Provider value={{ session, user, loading, signIn, signUpPatient, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
