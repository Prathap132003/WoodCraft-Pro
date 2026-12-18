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
 * Session + profile (role) for the signed-in user. Role is read from the
 * database profile; every permission is enforced again by RLS.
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
        // Defer: supabase-js forbids awaiting other auth calls inside this callback.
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
    await services.auth.signOut();
    set({ status: 'signed-out', session: null, profile: null });
  },
}));

export const homePathFor = (role: Profile['role'] | undefined) =>
  role === 'OWNER' ? '/owner' : role === 'STAFF' ? '/staff' : '/customer';
