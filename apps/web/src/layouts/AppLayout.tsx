import { useEffect, useState, type ComponentType, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  ClipboardList,
  FileText,
  Globe,
  Images,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  Palette,
  Search,
  Settings,
  Smartphone,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { queryKeys } from '@woodcraft/shared-services';
import type { UserRole } from '@woodcraft/shared-types';
import { whatsappLink } from '@woodcraft/shared-utils';
import { BUSINESS_WHATSAPP, services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Avatar, cx } from '@/components/ui';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
  mobile?: boolean;
}

function navFor(role: UserRole): NavItem[] {
  switch (role) {
    case 'OWNER':
      return [
        { to: '/owner', label: 'nav.dashboard', icon: LayoutDashboard, end: true, mobile: true },
        { to: '/owner/customers', label: 'nav.customers', icon: Users, mobile: true },
        { to: '/owner/projects', label: 'nav.projects', icon: Briefcase, mobile: true },
        { to: '/owner/enquiries', label: 'nav.enquiries', icon: MessageSquareText, mobile: true },
        { to: '/owner/team', label: 'nav.staff', icon: UsersRound },
        { to: '/owner/gallery', label: 'gallery.manage', icon: Images },
        { to: '/designs', label: 'nav.designs', icon: Palette },
        { to: '/settings', label: 'nav.settings', icon: Settings },
      ];
    case 'STAFF':
      return [
        { to: '/staff', label: 'nav.dashboard', icon: LayoutDashboard, end: true, mobile: true },
        { to: '/staff/tasks', label: 'nav.myTasks', icon: ClipboardList, mobile: true },
        { to: '/staff/enquiries', label: 'nav.enquiries', icon: MessageSquareText, mobile: true },
        { to: '/settings', label: 'nav.profile', icon: Settings, mobile: true },
      ];
    default:
      return [
        { to: '/customer', label: 'nav.dashboard', icon: Home, end: true, mobile: true },
        { to: '/customer/enquiries', label: 'nav.myEnquiries', icon: FileText, mobile: true },
        { to: '/designs', label: 'nav.designs', icon: Palette, mobile: true },
        { to: '/settings', label: 'nav.profile', icon: Settings, mobile: true },
      ];
  }
}

function NotificationBell() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const profile = useAuth((s) => s.profile);
  const unread = useQuery({ queryKey: queryKeys.notifications.unread, queryFn: () => services.notifications.unreadCount(), refetchInterval: 120_000 });

  useEffect(() => {
    if (!profile) return;
    return services.notifications.subscribe(profile.id, () => {
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    });
  }, [profile, qc]);

  const count = unread.data ?? 0;
  return (
    <NavLink
      to="/notifications"
      className="relative rounded-full p-2.5 text-walnut hover:bg-beige/70"
      aria-label={`${t('nav.notifications')}${count ? ` (${count})` : ''}`}
    >
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </NavLink>
  );
}

/** Owner/staff: searches customers, projects and enquiries. */
function HeaderSearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <form onSubmit={submit} role="search" className="relative hidden w-full max-w-sm md:block">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('brand.searchAnything')}
        aria-label={t('common.search')}
        className="h-11 w-full rounded-full border border-line bg-surface pl-11 pr-4 text-sm shadow-[var(--shadow-soft)] placeholder:text-muted/80 focus:border-caramel focus:outline-none focus:ring-4 focus:ring-caramel/15"
      />
    </form>
  );
}

export function AppLayout() {
  const { t } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const signOut = useAuth((s) => s.signOut);
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const items = navFor(profile.role);
  const mobileItems = items.filter((i) => i.mobile).slice(0, 4);
  const wa = whatsappLink(BUSINESS_WHATSAPP, `Hello Triple Dot WoodCraft, this is ${profile.full_name}.`);

  const doSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1.5" aria-label="Main">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setDrawer(false)}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-medium transition',
              isActive
                ? 'bg-gradient-to-r from-[#c9965f] to-[#9c6a3c] text-white shadow-[0_8px_18px_-8px_rgb(0_0_0/0.55),inset_0_1px_0_rgb(255_255_255/0.25)]'
                : 'text-cream/85 hover:bg-white/10 hover:text-white',
            )
          }
        >
          <item.icon className="size-5" />
          {t(item.label)}
        </NavLink>
      ))}
    </nav>
  );

  const sidebarBody = (
    <>
      <div className="mb-8 flex flex-col items-center rounded-2xl bg-cream/95 px-3 py-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]">
        <Logo size="lg" to={profile.role === 'OWNER' ? '/owner' : profile.role === 'STAFF' ? '/staff' : '/customer'} />
      </div>
      {nav}
      <div className="mt-6 space-y-4 border-t border-white/15 pt-5">
        <Link
          to="/"
          onClick={() => setDrawer(false)}
          className="flex w-full items-center gap-3.5 rounded-xl px-4 py-2.5 text-[15px] text-cream/85 hover:bg-white/10 hover:text-white"
        >
          <Globe className="size-5" /> {t('brand.visitWebsite')}
        </Link>
        <Link
          to="/install"
          onClick={() => setDrawer(false)}
          className="flex w-full items-center gap-3.5 rounded-xl px-4 py-2.5 text-[15px] text-cream/85 hover:bg-white/10 hover:text-white"
        >
          <Smartphone className="size-5" /> {t('install.cta')}
        </Link>
        <LanguageSwitcher tone="dark" />
        <button
          onClick={() => void doSignOut()}
          className="flex w-full items-center gap-3.5 rounded-xl px-4 py-2.5 text-[15px] text-cream/85 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-5" /> {t('common.signOut')}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar – walnut wood */}
      <aside className="wood sticky top-0 hidden h-dvh w-72 shrink-0 flex-col overflow-y-auto p-5 lg:flex">{sidebarBody}</aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-wood/60" onClick={() => setDrawer(false)} aria-label={t('common.close')} />
          <aside className="wood absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col overflow-y-auto p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <button onClick={() => setDrawer(false)} className="mb-3 self-end rounded-lg p-2 text-cream" aria-label={t('common.close')}>
              <X className="size-5" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line/60 bg-cream/85 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-6 lg:px-10">
          <button onClick={() => setDrawer(true)} className="rounded-xl p-2 text-walnut hover:bg-beige/70 lg:hidden" aria-label={t('nav.more')}>
            <Menu className="size-6" />
          </button>
          <div className="lg:hidden">
            <Logo className="[&_img]:h-11" />
          </div>
          {profile.role !== 'CUSTOMER' ? <HeaderSearch /> : <div className="flex-1" />}
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {profile.role === 'CUSTOMER' && wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-2 rounded-full border border-whatsapp/40 bg-surface px-4 py-2 text-sm font-medium text-whatsapp hover:bg-forest-soft sm:inline-flex"
              >
                <MessageCircle className="size-4" /> {t('customerHome.chatWhatsapp')}
              </a>
            )}
            <NotificationBell />
            <NavLink to="/settings" className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 hover:bg-beige/70" aria-label={t('nav.profile')}>
              <Avatar name={profile.full_name} size={38} />
              <span className="hidden text-sm font-semibold text-wood sm:block">{profile.full_name.split(' ')[0]}</span>
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-10 lg:pb-10">
          <Outlet />
        </main>

        {/* Mobile bottom navigation – active tab is a walnut pill */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid gap-1 border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md lg:hidden"
          style={{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }}
          aria-label="Primary"
        >
          {mobileItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx(
                  'mb-1.5 flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-medium transition',
                  isActive ? 'bg-gradient-to-b from-[#7a4b2b] to-[#4f2f1b] text-white shadow-md' : 'text-muted',
                )
              }
            >
              <item.icon className="size-5" />
              <span className="max-w-full truncate px-1">{t(item.label)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
