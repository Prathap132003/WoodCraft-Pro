import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import {
  forgotPasswordSchema,
  loginSchema,
  phoneOtpRequestSchema,
  phoneOtpVerifySchema,
  resetPasswordSchema,
  signupSchema,
  z,
} from '@woodcraft/shared-validation';
import { toAppError } from '@woodcraft/shared-services';
import { services } from '@/services/supabase';
import { Button, Input } from '@/components/ui';
import { toast } from '@/stores/toast';
import { useAuth } from '@/stores/auth';

/** Phone OTP needs an SMS provider in Supabase Auth; enable with VITE_PHONE_OTP=true. */
const PHONE_OTP_ENABLED = import.meta.env.VITE_PHONE_OTP === 'true';

function otpError(e: unknown, t: (k: string) => string) {
  const msg = toAppError(e).message;
  return /phone provider|sms/i.test(msg) ? t('auth.otpUnavailable') : msg;
}

function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-4xl font-semibold text-wood">{title}</h1>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}

export function LoginPage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'email' | 'otp'>('email');
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await services.auth.signIn(v.email, v.password);
      // Auth store reacts to SIGNED_IN and GuestOnly redirects by role.
    } catch (e) {
      const err = toAppError(e);
      setFormError(err.code === 'AUTH' ? t('auth.invalidCredentials') : t(err.i18nKey));
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.welcomeBack')} subtitle={t('auth.signInSubtitle')} />
      {mode === 'email' ? (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <FormError message={formError} />
          <Input label={t('auth.email')} type="email" autoComplete="email" required error={errors.email?.message} {...form.register('email')} />
          <Input
            label={t('auth.password')}
            type="password"
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...form.register('password')}
          />
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-sm font-medium text-walnut hover:underline">
              {t('auth.forgotPassword')}
            </Link>
          </div>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t('auth.signIn')}
          </Button>
        </form>
      ) : (
        <PhoneOtpForm />
      )}
      {PHONE_OTP_ENABLED && (
        <button onClick={() => setMode(mode === 'email' ? 'otp' : 'email')} className="mt-4 w-full text-center text-sm text-walnut hover:underline">
          {mode === 'email' ? t('auth.useOtp') : t('auth.signIn')}
        </button>
      )}
      <p className="mt-8 text-center text-sm text-muted">
        {t('auth.noAccount')}{' '}
        <Link to="/signup" className="font-semibold text-walnut hover:underline">
          {t('auth.signUp')}
        </Link>
      </p>
    </>
  );
}

/** Phone OTP – works when an SMS provider is configured in Supabase Auth. */
function PhoneOtpForm() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const request = useForm<z.infer<typeof phoneOtpRequestSchema>>({ resolver: zodResolver(phoneOtpRequestSchema), defaultValues: { phone: '+91' } });
  const verify = useForm<z.infer<typeof phoneOtpVerifySchema>>({ resolver: zodResolver(phoneOtpVerifySchema) });

  if (!sentTo) {
    return (
      <form
        noValidate
        className="space-y-5"
        onSubmit={request.handleSubmit(async (v) => {
          setFormError(null);
          try {
            await services.auth.sendPhoneOtp(v.phone);
            verify.setValue('phone', v.phone);
            setSentTo(v.phone);
          } catch (e) {
            setFormError(otpError(e, t));
          }
        })}
      >
        <FormError message={formError} />
        <Input label={t('auth.phone')} type="tel" autoComplete="tel" inputMode="tel" error={request.formState.errors.phone?.message} {...request.register('phone')} />
        <Button type="submit" size="lg" className="w-full" loading={request.formState.isSubmitting}>
          {t('auth.sendOtp')}
        </Button>
      </form>
    );
  }
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={verify.handleSubmit(async (v) => {
        setFormError(null);
        try {
          await services.auth.verifyPhoneOtp(v.phone, v.token);
        } catch (e) {
          setFormError(otpError(e, t));
        }
      })}
    >
      <p className="text-sm text-muted">{t('auth.otpSent', { phone: sentTo })}</p>
      <FormError message={formError} />
      <Input label={t('auth.otpCode')} inputMode="numeric" autoComplete="one-time-code" maxLength={6} error={verify.formState.errors.token?.message} {...verify.register('token')} />
      <Button type="submit" size="lg" className="w-full" loading={verify.formState.isSubmitting}>
        {t('auth.verifyOtp')}
      </Button>
    </form>
  );
}

export function SignupPage() {
  const { t, i18n } = useTranslation();
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.input<typeof signupSchema>, unknown, z.output<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { language: i18n.language === 'ta' ? 'ta' : 'en' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      const res = await services.auth.signUp({ ...v, redirectTo: `${window.location.origin}/login` });
      if (res.needsConfirmation) setDone(true);
    } catch (e) {
      setFormError(toAppError(e).message);
    }
  });

  if (done) {
    return (
      <>
        <AuthHeading title={t('auth.signUp')} />
        <p className="rounded-2xl bg-forest-soft px-5 py-4 text-forest">{t('auth.checkEmail')}</p>
        <Link to="/login" className="mt-6 inline-block font-semibold text-walnut hover:underline">
          {t('auth.signIn')}
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading title={t('auth.signUp')} subtitle={t('auth.signUpSubtitle')} />
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError message={formError} />
        <Input label={t('auth.fullName')} autoComplete="name" required error={errors.fullName?.message} {...form.register('fullName')} />
        <Input label={t('auth.email')} type="email" autoComplete="email" required error={errors.email?.message} {...form.register('email')} />
        <Input
          label={t('auth.phone')}
          type="tel"
          autoComplete="tel"
          hint={t('common.optional')}
          error={errors.phone?.message}
          {...form.register('phone')}
        />
        <Input
          label={t('auth.password')}
          type="password"
          autoComplete="new-password"
          required
          hint={t('validation.password')}
          error={errors.password?.message}
          {...form.register('password')}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {t('auth.signUp')}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-walnut hover:underline">
          {t('auth.signIn')}
        </Link>
      </p>
    </>
  );
}

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const form = useForm<z.infer<typeof forgotPasswordSchema>>({ resolver: zodResolver(forgotPasswordSchema) });
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await services.auth.requestPasswordReset(v.email, `${window.location.origin}/reset-password`);
    } catch {
      /* Do not reveal whether the account exists. */
    }
    setSent(true);
  });
  return (
    <>
      <AuthHeading title={t('auth.forgotPassword')} />
      {sent ? (
        <p className="rounded-2xl bg-forest-soft px-5 py-4 text-forest">{t('auth.resetLinkSent')}</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <Input label={t('auth.email')} type="email" autoComplete="email" error={form.formState.errors.email?.message} {...form.register('email')} />
          <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
            {t('auth.sendResetLink')}
          </Button>
        </form>
      )}
      <Link to="/login" className="mt-8 inline-block text-sm font-semibold text-walnut hover:underline">
        ← {t('auth.signIn')}
      </Link>
    </>
  );
}

/** Reached from the reset e-mail; supabase-js exchanges the code for a recovery session. */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const session = useAuth((s) => s.session);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof resetPasswordSchema>>({ resolver: zodResolver(resetPasswordSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await services.auth.updatePassword(v.password);
      toast.success(t('auth.passwordUpdated'));
      navigate('/login', { replace: true, state: { from: location.pathname } });
    } catch (e) {
      setFormError(toAppError(e).message);
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.setNewPassword')} />
      {!session && <p className="mb-4 text-sm text-muted">{t('common.loading')}</p>}
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError message={formError} />
        <Input label={t('auth.password')} type="password" autoComplete="new-password" error={errors.password?.message} {...form.register('password')} />
        <Input
          label={t('auth.confirmPassword')}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register('confirmPassword')}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={!session}>
          {t('common.save')}
        </Button>
      </form>
    </>
  );
}
