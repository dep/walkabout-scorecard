import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Profile } from '../types';

interface SignUpResult {
  error: string | null;
  needsConfirmation: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isDemo: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, username: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
  enterDemoMode: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const DEMO_PROFILE: Profile = {
  id: 'demo',
  username: 'demo',
  display_name: 'Demo Player',
  avatar_url: null,
  push_token: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  async function fetchProfile(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (!error && data) {
        setProfile(data as Profile);
      }
    } catch {
      // Silent fail - profile fetch failure shouldn't block auth
    }
  }

  async function refreshProfile() {
    if (user) await fetchProfile(user.id);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchProfile(s.user.id).finally(() => {
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    }).catch(() => {
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchProfile(s.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string): Promise<string | null> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return error.message;
      }
      return null;
    } catch (e: any) {
      return e?.message ?? 'An unexpected error occurred during sign in.';
    }
  }

  async function signUp(email: string, password: string, username: string): Promise<SignUpResult> {
    try {
      // Check username availability
      const { data: existing, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username.toLowerCase())
        .maybeSingle();

      if (!checkError && existing) {
        return { error: 'Username is already taken.', needsConfirmation: false };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username: username.toLowerCase(), display_name: username },
        },
      });

      if (error) {
        return { error: error.message, needsConfirmation: false };
      }

      const needsConfirmation = !!data.user && !data.session;
      return { error: null, needsConfirmation };
    } catch (e: any) {
      return { error: e?.message ?? 'An unexpected error occurred during sign up.', needsConfirmation: false };
    }
  }

  function enterDemoMode() {
    setIsDemo(true);
    setProfile(DEMO_PROFILE);
  }

  async function signOut() {
    if (isDemo) {
      setIsDemo(false);
      setProfile(null);
      return;
    }
    try {
      await supabase.auth.signOut();
    } catch {
      // Silent fail
    }
  }

  async function deleteAccount(): Promise<string | null> {
    try {
      // The database function handles all data deletion and auth user deletion
      const { error } = await supabase.rpc('delete_user_account');
      if (error) return error.message;

      // Clear local state
      setSession(null);
      setUser(null);
      setProfile(null);

      return null;
    } catch (e: any) {
      return e?.message ?? 'Failed to delete account. Please try again.';
    }
  }

  return (
    <AuthContext.Provider value={{ session, user, profile, isLoading, isDemo, signIn, signUp, signOut, refreshProfile, deleteAccount, enterDemoMode }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
