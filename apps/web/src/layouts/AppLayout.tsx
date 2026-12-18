import { useEffect, useState, type ComponentType } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  ClipboardList,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Palette,
  Settings,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { queryKeys } from '@woodcraft/shared-services';
import type { UserRole } from '@woodcraft/shared-types';
import { services } from '@/services/supabase';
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
        { to: '/owner/enquiries', label: 'nav.enquiries', icon: MessageSquareText, mobile: true },
        { to: '/owner/projects', label: 'nav.projects', icon: Briefcase, mobile: true },
        { to: '/owner/team', label: 'nav.staff', icon: UsersRound },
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
        { to: '/customer', label: 'nav.home', icon: Home, end: true, mobile: true },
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
      className="relative rounded-xl p-2 text-ink hover:bg-beige/60"
      aria-label={`${t('nav.notifications')}${count ? ` (${count})` : ''}`}
    >
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </NavLink>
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

  const doSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const sidebar = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setDrawer(false)}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition',
              isActive ? 'bg-cream text-wood shadow-sm' : 'text-cream/75 hover:bg-white/8 hover:text-cream',
            )
          }
        >
          <item.icon className="size-5" />
          {t(item.label)}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="wood-grain sticky top-0 hidden h-dvh w-72 shrink-0 flex-col p-5 lg:flex">
        <div className="mb-8 px-1">
          <Logo tone="light" to="/" />
        </div>
        {sidebar}
        <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
          <LanguageSwitcher tone="dark" />
          <div className="flex items-center gap-3">
            <Avatar name={profile.full_name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-cream">{profile.full_name}</p>
              <p className="text-xs text-cream/60">{t(`roles.${profile.role}`)}</p>
            </div>
            <button onClick={() => void doSignOut()} className="rounded-lg p-2 text-cream/70 hover:bg-white/10 hover:text-cream" aria-label={t('common.signOut')}>
              <LogOut className="size-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-wood/60" onClick={() => setDrawer(false)} aria-label={t('common.close')} />
          <aside className="wood-grain absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <div className="mb-8 flex items-center justify-between">
              <Logo tone="light" />
              <button onClick={() => setDrawer(false)} className="rounded-lg p-2 text-cream" aria-label={t('common.close')}>
                <X className="size-5" />
              </button>
            </div>
            {sidebar}
            <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
              <LanguageSwitcher tone="dark" />
              <button onClick={() => void doSignOut()} className="flex items-center gap-2 text-sm text-cream/80">
                <LogOut className="size-4" /> {t('common.signOut')}
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line/70 bg-cream/85 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-6 lg:px-10">
          <div className="flex items-center gap-2 lg:hidden">
            <button onClick={() => setDrawer(true)} className="rounded-xl p-2 hover:bg-beige/60" aria-label={t('nav.more')}>
              <Menu className="size-5" />
            </button>
            <Logo compact />
          </div>
          <p className="hidden text-sm text-muted lg:block">{t('app.tagline')}</p>
          <div className="flex items-center gap-2">
            <NotificationBell />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-10 lg:pb-10">
          <Outlet />
        </main>

        {/* Mobile bottom navigation */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
          style={{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }}
          aria-label="Primary"
        >
          {mobileItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx('flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium', isActive ? 'text-walnut' : 'text-muted')
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cx('rounded-full px-4 py-1 transition', isActive && 'bg-gold-soft')}>
                    <item.icon className="size-5" />
                  </span>
                  <span className="max-w-full truncate px-1">{t(item.label)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
