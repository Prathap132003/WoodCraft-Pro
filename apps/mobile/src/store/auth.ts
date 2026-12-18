import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { Profile } from '@woodcraft/shared-types';
import { isLanguage } from '@woodcraft/shared-i18n';
import { services, supabase } from '@/services/supabase';
import { setLanguage } from '@/services/i18n';

type Status = 'loading' | 'signed-out' | 'signed-in' | 'error';

interface AuthState {
  status: Status;
  session: Session | null;
  profile: Profile | null;
  error: string | null;
  init: () => () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

/**
 * The signed-in user's session and database profile (role, language).
 * The role only drives navigation; RLS enforces every permission.
 */
export const useAuth = create<AuthState>((set) => ({
  status: 'loading',
  session: null,
  profile: null,
  error: null,

  init: () => {
    const load = async (session: Session | null) => {
      if (!session) {
        set({ status: 'signed-out', session: null, profile: null, error: null });
        return;
      }
      set({ session });
      try {
        const profile = await services.auth.getMyProfile();
        if (!profile) {
          set({ status: 'error', profile: null, error: 'Profile not found' });
          return;
        }
        if (isLanguage(profile.language)) await setLanguage(profile.language);
        set({ status: 'signed-in', profile, error: null });
      } catch (e) {
        set({ status: 'error', profile: null, error: e instanceof Error ? e.message : 'Error' });
      }
    };

    void supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setTimeout(() => void load(session), 0);
      } else if (event === 'TOKEN_REFRESHED') {
        set({ session });
      }
    });
    return () => data.subscription.unsubscribe();
  },

  refreshProfile: async () => {
    const profile = await services.auth.getMyProfile();
    set({ profile });
  },

  signOut: async () => {
    try {
      await services.auth.signOut();
    } finally {
      set({ status: 'signed-out', session: null, profile: null });
    }
  },
}));

export const homeFor = (role: Profile['role'] | undefined) =>
  role === 'OWNER' ? '/owner' : role === 'STAFF' ? '/staff' : '/customer';
