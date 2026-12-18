import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ButtonLink } from '@/components/ui';
import { homePathFor, useAuth } from '@/stores/auth';

export function PublicLayout() {
  const { t } = useTranslation();
  const { status, profile } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-medium text-ink/80 md:flex">
            <Link to="/designs" className="hover:text-walnut">
              {t('nav.designs')}
            </Link>
            <a href="/#process" className="hover:text-walnut">
              {t('landing.processTitle')}
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            {status === 'signed-in' && profile ? (
              <ButtonLink to={homePathFor(profile.role)} size="sm">
                {t('nav.dashboard')}
              </ButtonLink>
            ) : (
              <ButtonLink to="/login" size="sm">
                {t('auth.signIn')}
              </ButtonLink>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="wood-grain text-cream/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Logo tone="light" />
            <p className="mt-3 text-sm">{t('app.tagline')}</p>
          </div>
          <div className="sm:hidden">
            <LanguageSwitcher tone="dark" />
          </div>
          <p className="text-xs text-cream/50">© {new Date().getFullYear()} WoodCraft Pro</p>
        </div>
      </footer>
    </div>
  );
}

export function AuthLayout() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="wood-grain relative hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <Logo tone="light" />
        <div>
          <p className="font-display text-5xl font-semibold leading-tight text-cream">{t('app.tagline')}</p>
          <p className="mt-4 max-w-md text-cream/70">{t('landing.heroBody')}</p>
        </div>
        <div className="pointer-events-none absolute -right-24 bottom-0 h-[70%] w-[55%] rounded-tl-[40%] border-l-[18px] border-t-[18px] border-gold/30" aria-hidden />
      </div>
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <div className="lg:invisible">
            <Logo />
          </div>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-16">
          <div className="w-full max-w-md animate-in">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
