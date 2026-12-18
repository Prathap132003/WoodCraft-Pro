import type { Profile } from '@woodcraft/shared-types';
import type { WoodcraftClient } from './client';
import { AppError, toAppError, unwrap } from './errors';

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  language?: 'en' | 'ta';
  /** Where the confirmation e-mail should send the user back to. */
  redirectTo?: string;
}

export function authService(db: WoodcraftClient) {
  return {
    async signIn(email: string, password: string) {
      const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw toAppError(error);
      return data.session;
    },

    /** New accounts are always CUSTOMER – the role is assigned by the database, not by metadata. */
    async signUp(input: SignUpInput) {
      const { data, error } = await db.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          emailRedirectTo: input.redirectTo,
          data: { full_name: input.fullName.trim(), phone: input.phone ?? null, language: input.language ?? 'en' },
        },
      });
      if (error) throw toAppError(error);
      return { session: data.session, needsConfirmation: !data.session };
    },

    async sendPhoneOtp(phone: string) {
      const { error } = await db.auth.signInWithOtp({ phone });
      if (error) throw toAppError(error);
    },

    async verifyPhoneOtp(phone: string, token: string) {
      const { data, error } = await db.auth.verifyOtp({ phone, token, type: 'sms' });
      if (error) throw toAppError(error);
      return data.session;
    },

    async requestPasswordReset(email: string, redirectTo: string) {
      const { error } = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (error) throw toAppError(error);
    },

    async updatePassword(password: string) {
      const { error } = await db.auth.updateUser({ password });
      if (error) throw toAppError(error);
    },

    async signOut() {
      const { error } = await db.auth.signOut();
      if (error) throw toAppError(error);
    },

    async getSession() {
      const { data, error } = await db.auth.getSession();
      if (error) throw toAppError(error);
      return data.session;
    },

    /** The signed-in user's profile (role, language, business). */
    async getMyProfile(): Promise<Profile | null> {
      const { data: userData, error: userError } = await db.auth.getUser();
      if (userError) throw toAppError(userError);
      const user = userData.user;
      if (!user) return null;
      const profile = unwrap(await db.from('profiles').select('*').eq('id', user.id).maybeSingle());
      if (profile && !profile.is_active) throw new AppError('FORBIDDEN', 'Account deactivated');
      return profile;
    },

    async updateMyProfile(patch: { full_name?: string; phone?: string | null; language?: 'en' | 'ta'; avatar_path?: string | null }) {
      const { data: userData } = await db.auth.getUser();
      if (!userData.user) throw new AppError('AUTH', 'Not signed in');
      return unwrap(await db.from('profiles').update(patch).eq('id', userData.user.id).select('*').single());
    },
  };
}
