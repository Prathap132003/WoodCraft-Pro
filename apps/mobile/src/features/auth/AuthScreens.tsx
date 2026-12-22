import { useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { forgotPasswordSchema, loginSchema, phoneOtpRequestSchema, phoneOtpVerifySchema, signupSchema, z } from '@woodcraft/shared-validation';
import { toAppError } from '@woodcraft/shared-services';
import { services } from '@/services/supabase';
import { setLanguage } from '@/services/i18n';
import { Button, Screen, T } from '@/components/ui';
import { FormInput } from '@/components/form';
import { colors, radius, serif, space } from '@/theme';
import { LOGO_FULL } from '@/components/brand';

/** Phone OTP needs an SMS provider in Supabase Auth; enable with EXPO_PUBLIC_PHONE_OTP=true. */
const PHONE_OTP_ENABLED = process.env.EXPO_PUBLIC_PHONE_OTP === 'true';

/** Friendly message for Supabase's "Unsupported phone provider" (no SMS provider configured). */
function otpError(e: unknown, t: (k: string) => string) {
  const msg = toAppError(e).message;
  return /phone provider|sms/i.test(msg) ? t('auth.otpUnavailable') : msg;
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { t, i18n } = useTranslation();
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.langRow}>
        <View style={styles.lang}>
          {(['en', 'ta'] as const).map((l) => (
            <Pressable
              key={l}
              onPress={() => void setLanguage(l)}
              accessibilityRole="button"
              accessibilityState={{ selected: i18n.language === l }}
              style={[styles.langBtn, i18n.language === l && { backgroundColor: colors.white }]}
            >
              <Text style={{ fontWeight: '600', color: colors.ink }}>{l === 'en' ? 'EN' : 'தமிழ்'}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Image source={LOGO_FULL} style={styles.logo} resizeMode="contain" accessibilityLabel={`Triple Dot WoodCraft – ${t('app.tagline')}`} />
      <T variant="title" style={{ marginTop: space.lg, fontFamily: serif }}>
        {title}
      </T>
      {subtitle ? (
        <T variant="caption" style={{ marginTop: 4, marginBottom: space.xl, fontSize: 15 }}>
          {subtitle}
        </T>
      ) : (
        <View style={{ height: space.xl }} />
      )}
      {children}
    </Screen>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.formError} accessibilityRole="alert">
      <T color={colors.danger}>{message}</T>
    </View>
  );
}

export function LoginScreen() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'email' | 'otp'>('email');
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const submit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      await services.auth.signIn(v.email, v.password);
      // Auth store reacts to SIGNED_IN; the root navigator routes by role.
    } catch (e) {
      const err = toAppError(e);
      setError(err.code === 'AUTH' ? t('auth.invalidCredentials') : t(err.i18nKey));
    }
  });

  return (
    <AuthShell title={t('auth.welcomeBack')} subtitle={t('auth.signInSubtitle')}>
      {mode === 'email' ? (
        <>
          <FormError message={error} />
          <FormInput control={form.control} name="email" label={t('auth.email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
          <FormInput control={form.control} name="password" label={t('auth.password')} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={() => void submit()} />
          <Link href="/forgot-password" style={styles.link}>
            {t('auth.forgotPassword')}
          </Link>
          <Button title={t('auth.signIn')} onPress={submit} loading={form.formState.isSubmitting} style={{ marginTop: space.lg }} />
        </>
      ) : (
        <OtpForm />
      )}
      {PHONE_OTP_ENABLED && (
        <Button title={mode === 'email' ? t('auth.useOtp') : t('auth.signIn')} variant="ghost" onPress={() => setMode(mode === 'email' ? 'otp' : 'email')} style={{ marginTop: space.sm }} />
      )}
      <View style={styles.footer}>
        <T variant="caption">{t('auth.noAccount')} </T>
        <Link href="/signup" style={[styles.link, { marginTop: 0 }]}>
          {t('auth.signUp')}
        </Link>
      </View>
    </AuthShell>
  );
}

/** Works when an SMS provider is configured in Supabase Auth. */
function OtpForm() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useForm<z.infer<typeof phoneOtpRequestSchema>>({ resolver: zodResolver(phoneOtpRequestSchema), defaultValues: { phone: '+91' } });
  const verify = useForm<z.infer<typeof phoneOtpVerifySchema>>({ resolver: zodResolver(phoneOtpVerifySchema), defaultValues: { phone: '', token: '' } });

  if (!sentTo) {
    return (
      <>
        <FormError message={error} />
        <FormInput control={request.control} name="phone" label={t('auth.phone')} keyboardType="phone-pad" autoComplete="tel" />
        <Button
          title={t('auth.sendOtp')}
          loading={request.formState.isSubmitting}
          onPress={request.handleSubmit(async (v) => {
            setError(null);
            try {
              await services.auth.sendPhoneOtp(v.phone);
              verify.setValue('phone', v.phone);
              setSentTo(v.phone);
            } catch (e) {
              setError(otpError(e, t));
            }
          })}
        />
      </>
    );
  }
  return (
    <>
      <T variant="caption" style={{ marginBottom: space.md }}>
        {t('auth.otpSent', { phone: sentTo })}
      </T>
      <FormError message={error} />
      <FormInput control={verify.control} name="token" label={t('auth.otpCode')} keyboardType="number-pad" maxLength={6} autoComplete="sms-otp" textContentType="oneTimeCode" />
      <Button
        title={t('auth.verifyOtp')}
        loading={verify.formState.isSubmitting}
        onPress={verify.handleSubmit(async (v) => {
          setError(null);
          try {
            await services.auth.verifyPhoneOtp(v.phone, v.token);
          } catch (e) {
            setError(otpError(e, t));
          }
        })}
      />
    </>
  );
}

export function SignupScreen() {
  const { t, i18n } = useTranslation();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.input<typeof signupSchema>, unknown, z.output<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', language: i18n.language === 'ta' ? 'ta' : 'en' },
  });
  const submit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      const res = await services.auth.signUp({ ...v, language: i18n.language === 'ta' ? 'ta' : 'en' });
      if (res.needsConfirmation) setDone(true);
    } catch (e) {
      setError(toAppError(e).message);
    }
  });

  return (
    <AuthShell title={t('auth.signUp')} subtitle={done ? undefined : t('auth.signUpSubtitle')}>
      {done ? (
        <View style={[styles.formError, { backgroundColor: colors.forestSoft }]}>
          <T color={colors.forest}>{t('auth.checkEmail')}</T>
        </View>
      ) : (
        <>
          <FormError message={error} />
          <FormInput control={form.control} name="fullName" label={t('auth.fullName')} autoComplete="name" required />
          <FormInput control={form.control} name="email" label={t('auth.email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" required />
          <FormInput control={form.control} name="phone" label={t('auth.phone')} keyboardType="phone-pad" hint={t('common.optional')} />
          <FormInput control={form.control} name="password" label={t('auth.password')} secureTextEntry autoComplete="new-password" hint={t('validation.password')} required />
          <Button title={t('auth.signUp')} onPress={submit} loading={form.formState.isSubmitting} />
        </>
      )}
      <View style={styles.footer}>
        <T variant="caption">{t('auth.haveAccount')} </T>
        <Link href="/login" style={[styles.link, { marginTop: 0 }]}>
          {t('auth.signIn')}
        </Link>
      </View>
    </AuthShell>
  );
}

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const form = useForm<z.infer<typeof forgotPasswordSchema>>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });
  return (
    <AuthShell title={t('auth.forgotPassword')}>
      {sent ? (
        <View style={[styles.formError, { backgroundColor: colors.forestSoft }]}>
          <T color={colors.forest}>{t('auth.resetLinkSent')}</T>
        </View>
      ) : (
        <>
          <FormInput control={form.control} name="email" label={t('auth.email')} keyboardType="email-address" autoCapitalize="none" />
          <Button
            title={t('auth.sendResetLink')}
            loading={form.formState.isSubmitting}
            onPress={form.handleSubmit(async (v) => {
              try {
                // The reset link opens the web app, where the new password is set.
                await services.auth.requestPasswordReset(v.email, process.env.EXPO_PUBLIC_WEB_URL ? `${process.env.EXPO_PUBLIC_WEB_URL}/reset-password` : 'woodcraftpro://login');
              } catch {
                /* never reveal whether an account exists */
              }
              setSent(true);
            })}
          />
        </>
      )}
      <Button title={`← ${t('auth.signIn')}`} variant="ghost" onPress={() => router.back()} style={{ marginTop: space.md }} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  logo: { width: '100%', height: 170, marginTop: space.sm },
  lang: { flexDirection: 'row', backgroundColor: colors.beige, borderRadius: radius.md, padding: 3 },
  langBtn: { paddingHorizontal: 10, minHeight: 40, justifyContent: 'center', borderRadius: radius.sm },
  link: { color: colors.walnut, fontWeight: '600', fontSize: 15, marginTop: space.xs, paddingVertical: 8 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: space.xl },
  formError: { backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: space.md, marginBottom: space.lg },
});
