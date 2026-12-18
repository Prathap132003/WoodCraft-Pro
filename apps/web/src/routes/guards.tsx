import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { UserRole } from '@woodcraft/shared-types';
import { homePathFor, useAuth } from '@/stores/auth';
import { Button, ErrorState } from '@/components/ui';
import { LogoMark } from '@/components/Logo';

export function FullPageLoader() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream" role="status" aria-label={t('common.loading')}>
      <LogoMark className="size-14 animate-pulse" />
    </div>
  );
}

/**
 * UX-only routing by role. Data access is enforced by RLS regardless of
 * what the router allows.
 */
export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const { status, profile, error, signOut } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (status === 'loading') return <FullPageLoader />;
  if (status === 'signed-out') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (status === 'error' || !profile) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-cream">
        <ErrorState error={error === 'Account deactivated' ? new Error(t('auth.accountInactive')) : undefined} />
        <Button variant="secondary" onClick={() => void signOut()}>
          {t('common.signOut')}
        </Button>
      </div>
    );
  }
  if (!roles.includes(profile.role)) return <Navigate to={homePathFor(profile.role)} replace />;
  return <>{children}</>;
}

/** Sends signed-in users away from auth pages to their dashboard. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status, profile } = useAuth();
  if (status === 'loading') return <FullPageLoader />;
  if (status === 'signed-in' && profile) return <Navigate to={homePathFor(profile.role)} replace />;
  return <>{children}</>;
}
