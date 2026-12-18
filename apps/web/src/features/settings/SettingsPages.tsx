import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck } from 'lucide-react';
import { profileSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import type { Profile, UserRole } from '@woodcraft/shared-types';
import { timeAgo } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { setLanguage } from '@/services/i18n';
import { useAuth } from '@/stores/auth';
import { useAppMutation } from '@/hooks/useAppMutation';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Input,
  PageHeader,
  QueryState,
  Select,
  cx,
} from '@/components/ui';

export function SettingsPage() {
  const { t } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const refreshProfile = useAuth((s) => s.refreshProfile);
  const form = useForm<z.input<typeof profileSchema>, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile.full_name, phone: profile.phone ?? '', language: profile.language },
  });
  const save = useAppMutation(
    async (v: z.output<typeof profileSchema>) => {
      await services.auth.updateMyProfile(v);
      await setLanguage(v.language);
      await refreshProfile();
    },
    { invalidate: [queryKeys.me] },
  );

  return (
    <div className="animate-in">
      <PageHeader title={t('settings.title')} />
      <Card className="max-w-2xl">
        <CardHeader title={t('settings.profile')} subtitle={`${profile.email ?? profile.phone ?? ''} · ${t(`roles.${profile.role}`)}`} />
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-5 p-5 sm:p-7" noValidate>
          <Input label={t('auth.fullName')} error={form.formState.errors.full_name?.message} {...form.register('full_name')} />
          <Input label={t('auth.phone')} type="tel" error={form.formState.errors.phone?.message} {...form.register('phone')} />
          <Select
            label={t('common.language')}
            hint={t('settings.languageHint')}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ta', label: 'தமிழ் (Tamil)' },
            ]}
            {...form.register('language')}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={save.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

/** Owner: manage roles. Role changes go through set_user_role (owner-only, server-checked). */
export function TeamPage() {
  const { t } = useTranslation();
  const me = useAuth((s) => s.profile)!;
  const users = useQuery({ queryKey: [...queryKeys.staff.all, 'users'], queryFn: () => services.staff.allUsers() });
  const [pending, setPending] = useState<{ user: Profile; role: UserRole } | null>(null);
  const setRole = useAppMutation((v: { id: string; role: UserRole }) => services.staff.setRole(v.id, v.role), {
    invalidate: [queryKeys.staff.all],
    onSuccess: () => setPending(null),
  });
  const setActive = useAppMutation((v: { id: string; active: boolean }) => services.staff.setActive(v.id, v.active), { invalidate: [queryKeys.staff.all] });

  return (
    <div className="animate-in">
      <PageHeader title={t('settings.team')} />
      <Card>
        <QueryState query={users} isEmpty={(d) => d.length === 0}>
          {(rows) => (
            <ul className="divide-y divide-line/70">
              {rows.map((u) => (
                <li key={u.id} className={cx('flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center', !u.is_active && 'opacity-60')}>
                  <div className="flex flex-1 items-center gap-3">
                    <Avatar name={u.full_name} />
                    <div className="min-w-0">
                      <p className="font-medium">
                        {u.full_name} {u.id === me.id && <Badge tone="accent">you</Badge>}
                      </p>
                      <p className="truncate text-sm text-muted">{u.email ?? u.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      disabled={u.id === me.id}
                      onChange={(e) => setPending({ user: u, role: e.target.value as UserRole })}
                      className="h-10 rounded-xl border border-line bg-white px-3 text-sm"
                      aria-label={t('settings.changeRole')}
                    >
                      {(['OWNER', 'STAFF', 'CUSTOMER'] as const).map((r) => (
                        <option key={r} value={r}>
                          {t(`roles.${r}`)}
                        </option>
                      ))}
                    </select>
                    {u.id !== me.id && (
                      <Button size="sm" variant="secondary" onClick={() => setActive.mutate({ id: u.id, active: !u.is_active })}>
                        {u.is_active ? t('settings.deactivate') : t('settings.activate')}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        onConfirm={() => pending && setRole.mutate({ id: pending.user.id, role: pending.role })}
        title={t('settings.changeRole')}
        body={pending ? `${pending.user.full_name}: ${t(`roles.${pending.user.role}`)} → ${t(`roles.${pending.role}`)}` : ''}
        loading={setRole.isPending}
      />
    </div>
  );
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const list = useQuery({ queryKey: queryKeys.notifications.all, queryFn: () => services.notifications.list() });
  const markAll = useAppMutation(() => services.notifications.markAllRead(), { invalidate: [queryKeys.notifications.all], success: false });
  const markOne = useAppMutation((id: string) => services.notifications.markRead(id), { invalidate: [queryKeys.notifications.all], success: false });

  return (
    <div className="animate-in">
      <PageHeader
        title={t('notifications.title')}
        actions={
          <Button variant="secondary" icon={<CheckCheck className="size-4" />} onClick={() => markAll.mutate(undefined)} loading={markAll.isPending}>
            {t('notifications.markAllRead')}
          </Button>
        }
      />
      <Card>
        <QueryState query={list} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={<Bell className="size-6" />} title={t('notifications.empty')} />}>
          {(rows) => (
            <ul className="divide-y divide-line/70">
              {rows.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => !n.read_at && markOne.mutate(n.id)}
                    className={cx('flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-cream/50', !n.read_at && 'bg-gold-soft/40')}
                  >
                    <span className={cx('mt-1.5 size-2.5 shrink-0 rounded-full', n.read_at ? 'bg-transparent' : 'bg-gold')} aria-hidden />
                    <span className="flex-1">
                      <span className="block font-medium">{n.title}</span>
                      {n.body && <span className="block text-sm text-muted">{n.body}</span>}
                      <span className="mt-1 block text-xs text-muted/80">{timeAgo(n.created_at, i18n.language)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
    </div>
  );
}
