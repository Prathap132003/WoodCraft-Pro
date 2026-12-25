import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowUp, Mail, Menu, MessageCircle, Phone, Smartphone, X } from 'lucide-react';
import { telLink, whatsappLink } from '@woodcraft/shared-utils';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { BUSINESS_WHATSAPP } from '@/services/supabase';
import { homePathFor, useAuth } from '@/stores/auth';
import { cx } from '@/components/ui';

export function PublicLayout() {
  const { t } = useTranslation();
  const { status, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // On the home page the header floats transparently over the full-screen hero.
  const overlay = isHome && !scrolled && !open;
  // The home page is dark, so its header stays dark glass after scrolling.
  const dark = isHome && !open;
  const links = [
    { href: `${isHome ? '' : '/'}#home`, label: t('landing.nav.home') },
    { href: `${isHome ? '' : '/'}#about`, label: t('landing.nav.about') },
    { href: `${isHome ? '' : '/'}#services`, label: t('landing.nav.services') },
    { href: `${isHome ? '' : '/'}#projects`, label: t('landing.nav.projects') },
    { href: `${isHome ? '' : '/'}#contact`, label: t('landing.nav.contact') },
  ];
  const wa = whatsappLink(BUSINESS_WHATSAPP);
  const tel = telLink(BUSINESS_WHATSAPP);

  const account =
    status === 'signed-in' && profile ? (
      <Link to={homePathFor(profile.role)} className="rounded-full bg-walnut px-5 py-2 text-sm font-semibold text-cream hover:bg-wood">
        {t('nav.dashboard')}
      </Link>
    ) : (
      <>
        <Link
          to="/login"
          className={cx(
            'rounded-full border px-5 py-2 text-sm font-semibold transition',
            dark ? 'border-cream/60 text-cream hover:bg-white/10' : 'border-walnut/60 text-walnut hover:bg-beige',
          )}
        >
          {t('auth.signIn')}
        </Link>
        <Link to="/signup" className="rounded-full bg-walnut px-5 py-2 text-sm font-semibold text-cream hover:bg-wood">
          {t('auth.signUp')}
        </Link>
      </>
    );

  return (
    <div className="flex min-h-dvh flex-col">
      <header
        className={cx(
          'top-0 z-40 transition-all duration-500',
          isHome ? 'fixed inset-x-0' : 'sticky',
          overlay
            ? 'border-b border-transparent bg-transparent'
            : dark
              ? 'border-b border-white/10 bg-[#140c07]/75 shadow-lg backdrop-blur-md'
              : 'border-b border-line/60 bg-cream/90 shadow-sm backdrop-blur-md',
        )}
      >
        <div className={cx('mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-all duration-500 sm:px-6', overlay ? 'py-4' : 'py-1.5')}>
          <span className={cx('rounded-2xl transition-all duration-500', dark && 'bg-cream/90 px-2 shadow-lg')}>
            <Logo size={overlay ? 'md' : 'lg'} />
          </span>
          <nav className={cx('hidden items-center gap-7 text-sm font-medium lg:flex', dark ? 'text-cream/90' : 'text-ink/85')}>
            {links.map((l) => (
              <a key={l.href} href={l.href} className={cx('border-b-2 border-transparent py-1 hover:border-caramel', dark ? 'hover:text-white' : 'hover:text-walnut')}>
                {l.label}
              </a>
            ))}
            <NavLink to="/designs" className={({ isActive }) => cx('border-b-2 py-1', dark ? 'hover:text-white' : 'hover:text-walnut', isActive ? 'border-caramel text-walnut' : 'border-transparent')}>
              {t('nav.designs')}
            </NavLink>
          </nav>
          <div className="hidden items-center gap-2 sm:flex">
            <Link
              to="/install"
              className={cx(
                'inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition',
                dark ? 'border-cream/40 bg-white/10 text-cream backdrop-blur hover:bg-white/20' : 'border-caramel/60 bg-gold-soft text-walnut hover:bg-beige',
              )}
            >
              <Smartphone className="size-4" /> {t('install.cta')}
            </Link>
            <LanguageSwitcher tone={dark ? 'dark' : 'light'} />
            {account}
          </div>
          <button onClick={() => setOpen(!open)} className={cx('rounded-xl p-2 sm:hidden', dark ? 'text-cream' : 'text-walnut')} aria-label={t('nav.more')} aria-expanded={open}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        {open && (
          <div className="space-y-4 border-t border-line bg-cream px-4 py-4 sm:hidden">
            <nav className="grid gap-1">
              {links.map((l) => (
                <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-beige">
                  {l.label}
                </a>
              ))}
              <Link to="/designs" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-beige">
                {t('nav.designs')}
              </Link>
            </nav>
            <Link to="/install" onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-full bg-gold-soft px-4 py-2.5 font-semibold text-walnut">
              <Smartphone className="size-4" /> {t('install.cta')}
            </Link>
            <LanguageSwitcher />
            <div className="flex gap-2">{account}</div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="wood text-cream/85">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
          <div>
            <div className="inline-flex rounded-2xl bg-cream/95 px-4 py-2">
              <Logo size="lg" />
            </div>
            <p className="mt-3 text-sm italic">{t('app.tagline')}</p>
            <Link to="/install" className="mt-4 inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm font-semibold text-walnut hover:bg-white">
              <Smartphone className="size-4" /> {t('install.cta')}
            </Link>
          </div>
          <div>
            <p className="mb-3 font-semibold text-cream">{t('landing.quickLinks')}</p>
            <ul className="space-y-1.5 text-sm">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="hover:text-white">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-cream">{t('landing.contactUs')}</p>
            <div className="flex gap-2">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="flex size-10 items-center justify-center rounded-full ring-1 ring-cream/40 hover:bg-white/10" aria-label="WhatsApp">
                  <MessageCircle className="size-5" />
                </a>
              )}
              {tel && (
                <a href={tel} className="flex size-10 items-center justify-center rounded-full ring-1 ring-cream/40 hover:bg-white/10" aria-label={t('common.call')}>
                  <Phone className="size-5" />
                </a>
              )}
              <a href="mailto:prathaps132003@gmail.com" className="flex size-10 items-center justify-center rounded-full ring-1 ring-cream/40 hover:bg-white/10" aria-label="Email">
                <Mail className="size-5" />
              </a>
            </div>
          </div>
          <div>
            <p className="mb-1 font-semibold text-cream">{t('landing.accountTitle')}</p>
            <p className="mb-3 text-sm">{t('landing.accountBody')}</p>
            <div className="flex gap-2">
              <Link to="/login" className="rounded-full px-5 py-2 text-sm font-semibold ring-1 ring-cream/60 hover:bg-white/10">
                {t('auth.signIn')}
              </Link>
              <Link to="/signup" className="rounded-full bg-cream px-5 py-2 text-sm font-semibold text-walnut hover:bg-white">
                {t('auth.signUp')}
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 text-xs text-cream/70 sm:px-6">
            <p>
              © {new Date().getFullYear()} Triple Dot WoodCraft. {t('landing.rights')}
            </p>
            <a href="#home" className="flex size-9 items-center justify-center rounded-full bg-caramel text-white" aria-label="Back to top">
              <ArrowUp className="size-4" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AuthLayout() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="/brand/interiors/hero-living.webp" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-wood/90 via-wood/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="font-display text-5xl font-semibold leading-tight text-cream">
            {t('landing.heroTitleA')}
            <span className="block text-[#e7c49a]">{t('landing.heroTitleB')}</span>
          </p>
          <p className="mt-4 max-w-md text-cream/80">{t('landing.heroBody')}</p>
        </div>
      </div>
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Logo />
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
