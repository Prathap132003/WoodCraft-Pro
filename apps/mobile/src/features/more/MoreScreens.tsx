import { useEffect, useState } from 'react';
import { Alert, Image, Linking, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { materialRequestSchema, profileSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import { TASK_STATUSES } from '@woodcraft/shared-constants';
import type { TaskStatus, UserRole } from '@woodcraft/shared-types';
import { formatDate, formatDateTime, formatINR, mapsLink, telLink, timeAgo, whatsappShareLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { setLanguage } from '@/services/i18n';
import { useAppMutation, useMe } from '@/hooks';
import { useAuth } from '@/store/auth';
import { listOutbox, removeOp, retryOp, useOutbox, enqueue, type OutboxRow } from '@/offline/outbox';
import { processOutbox } from '@/offline/sync';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chips,
  Divider,
  EmptyState,
  Header,
  ListItem,
  QueryView,
  Row,
  Screen,
  Select,
  Sheet,
  StatusBadge,
  T,
  type IconName,
} from '@/components/ui';
import { FormInput, FormSelect } from '@/components/form';
import { NotificationBell } from '@/features/home/HomeScreens';
import { AddDesignSheet, DesignOwnerActions } from './GalleryManager';
import { colors, space } from '@/theme';

// ---------------------------------------------------------------------
// More menu (role-specific)
// ---------------------------------------------------------------------
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL || 'https://tripledotwoodcraft.vercel.app';

export function MoreScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const signOut = useAuth((s) => s.signOut);
  const { pending, problems } = useOutbox();

  const items: { icon: IconName; label: string; go: string }[] = [
    { icon: 'notifications-outline', label: t('nav.notifications'), go: '/notifications' },
    ...(me.role === 'OWNER' ? [{ icon: 'people-circle-outline' as IconName, label: t('settings.team'), go: '/team' }] : []),
    ...(me.role !== 'CUSTOMER' ? [{ icon: 'color-palette-outline' as IconName, label: t('nav.designs'), go: '/designs' }] : []),
    { icon: 'cloud-upload-outline', label: `${t('sync.title')}${pending + problems ? ` (${pending + problems})` : ''}`, go: '/sync' },
    { icon: 'settings-outline', label: t('nav.settings'), go: '/settings' },
  ];

  const confirmSignOut = () => {
    const warn = pending + problems > 0 ? `\n\n${t('sync.pending', { count: pending + problems })}` : '';
    Alert.alert(t('common.signOut'), `${t('common.areYouSure')}${warn}`, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.signOut'), style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <Screen>
      <Header title={t('mobile.more')} right={<NotificationBell />} />
      <Card>
        <Row>
          <Avatar name={me.full_name} size={52} />
          <View style={{ flex: 1 }}>
            <T variant="heading">{me.full_name}</T>
            <T variant="caption">
              {t(`roles.${me.role}`)} · {me.email ?? me.phone}
            </T>
          </View>
        </Row>
      </Card>
      <Card style={{ marginTop: space.md, paddingVertical: space.xs }}>
        {items.map((it, i) => (
          <View key={it.go}>
            {i > 0 && <Divider />}
            <ListItem left={<Ionicons name={it.icon} size={22} color={colors.walnut} />} title={it.label} onPress={() => router.push(it.go as never)} />
          </View>
        ))}
        <Divider />
        <ListItem
          left={<Ionicons name="globe-outline" size={22} color={colors.walnut} />}
          title={t('brand.visitWebsite')}
          subtitle={WEB_URL.replace(/^https?:\/\//, '')}
          right={<Ionicons name="open-outline" size={18} color={colors.muted} />}
          onPress={() => void Linking.openURL(WEB_URL)}
        />
      </Card>
      <Button title={t('common.signOut')} variant="secondary" icon="log-out-outline" onPress={confirmSignOut} style={{ marginTop: space.xl }} />
      <T variant="caption" style={{ textAlign: 'center', marginTop: space.lg }}>
        Triple Dot WoodCraft · {t('mobile.appVersion')} {Constants.expoConfig?.version}
      </T>
    </Screen>
  );
}

// ---------------------------------------------------------------------
export function SettingsScreen() {
  const { t } = useTranslation();
  const me = useMe()!;
  const refresh = useAuth((s) => s.refreshProfile);
  const form = useForm<z.input<typeof profileSchema>, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: me.full_name, phone: me.phone ?? '', language: me.language },
  });
  const save = useAppMutation(
    async (v: z.output<typeof profileSchema>) => {
      await services.auth.updateMyProfile(v);
      await setLanguage(v.language);
      await refresh();
    },
    { invalidate: [queryKeys.me] },
  );
  return (
    <Screen edges={['bottom']}>
      <FormInput control={form.control} name="full_name" label={t('auth.fullName')} />
      <FormInput control={form.control} name="phone" label={t('auth.phone')} keyboardType="phone-pad" />
      <FormSelect
        control={form.control}
        name="language"
        label={t('common.language')}
        options={[
          { value: 'en', label: 'English' },
          { value: 'ta', label: 'தமிழ் (Tamil)' },
        ]}
      />
      <T variant="caption" style={{ marginBottom: space.lg }}>
        {t('settings.languageHint')}
      </T>
      <Button title={t('common.save')} loading={save.isPending} onPress={form.handleSubmit((v) => save.mutate(v))} />
    </Screen>
  );
}

// ---------------------------------------------------------------------
export function NotificationsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const list = useQuery({ queryKey: queryKeys.notifications.all, queryFn: () => services.notifications.list() });
  const markAll = useAppMutation(() => services.notifications.markAllRead(), { invalidate: [queryKeys.notifications.all], success: false });
  const markOne = useAppMutation((id: string) => services.notifications.markRead(id), { invalidate: [queryKeys.notifications.all], success: false });
  return (
    <Screen edges={['bottom']} onRefresh={() => void list.refetch()} refreshing={list.isRefetching}>
      <Button title={t('notifications.markAllRead')} variant="secondary" icon="checkmark-done" small onPress={() => markAll.mutate(undefined)} style={{ alignSelf: 'flex-end', marginBottom: space.md }} />
      <Card style={{ paddingVertical: space.xs }}>
        <QueryView query={list} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="notifications-outline" title={t('notifications.empty')} />}>
          {(rows) =>
            rows.map((n, i) => {
              const data = n.data as Record<string, unknown>;
              return (
                <View key={n.id}>
                  {i > 0 && <Divider />}
                  <ListItem
                    left={<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: n.read_at ? 'transparent' : colors.gold }} />}
                    title={n.title}
                    subtitle={`${n.body ?? ''}\n${timeAgo(n.created_at, i18n.language)}`}
                    onPress={() => {
                      if (!n.read_at) markOne.mutate(n.id);
                      if (typeof data.project_id === 'string') router.push(`/projects/${data.project_id}`);
                      else if (typeof data.enquiry_id === 'string') router.push(`/enquiries/${data.enquiry_id}`);
                    }}
                  />
                </View>
              );
            })
          }
        </QueryView>
      </Card>
    </Screen>
  );
}

// ---------------------------------------------------------------------
/** Shows queued offline work; lets the user retry or discard failed/conflicting ops. */
export function SyncScreen() {
  const { t } = useTranslation();
  const me = useMe()!;
  const { pending, problems, syncing } = useOutbox();
  const [rows, setRows] = useState<OutboxRow[]>([]);
  const reload = async () => setRows(await listOutbox(me.id));
  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, problems]);

  return (
    <Screen edges={['bottom']}>
      <Button title={syncing ? t('sync.syncing') : t('sync.syncNow')} icon="sync" loading={syncing} onPress={() => void processOutbox(me.id).then(reload)} />
      <Card style={{ marginTop: space.md }}>
        {rows.length === 0 ? (
          <EmptyState icon="cloud-done-outline" title={t('sync.empty')} />
        ) : (
          rows.map((r, i) => (
            <View key={r.op_id}>
              {i > 0 && <Divider />}
              <View style={{ paddingVertical: space.md, gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="label" style={{ flex: 1 }}>
                    {r.label ?? r.kind}
                  </T>
                  <Badge tone={r.status === 'pending' ? 'warning' : 'danger'} label={r.status === 'conflict' ? t('sync.conflict') : r.status === 'failed' ? t('sync.failed') : t('sync.title')} />
                </Row>
                <T variant="caption">
                  {r.kind} · {formatDateTime(new Date(r.created_at))}
                  {r.attempts ? ` · ×${r.attempts}` : ''}
                </T>
                {r.last_error ? <T variant="caption" color={colors.danger}>{r.last_error}</T> : null}
                {r.status !== 'pending' && (
                  <Row style={{ marginTop: 4 }}>
                    {r.status === 'failed' && <Button small variant="secondary" title={t('sync.retry')} onPress={() => void retryOp(r).then(() => processOutbox(me.id)).then(reload)} />}
                    <Button
                      small
                      variant="ghost"
                      title={t('sync.discard')}
                      onPress={() =>
                        Alert.alert(t('sync.discard'), t('common.areYouSure'), [
                          { text: t('common.cancel'), style: 'cancel' },
                          { text: t('sync.discard'), style: 'destructive', onPress: () => void removeOp(r).then(reload) },
                        ])
                      }
                    />
                  </Row>
                )}
              </View>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

// ---------------------------------------------------------------------
export function TeamScreen() {
  const { t } = useTranslation();
  const me = useMe()!;
  const users = useQuery({ queryKey: [...queryKeys.staff.all, 'users'], queryFn: () => services.staff.allUsers() });
  const setRole = useAppMutation((v: { id: string; role: UserRole }) => services.staff.setRole(v.id, v.role), { invalidate: [queryKeys.staff.all] });
  const setActive = useAppMutation((v: { id: string; active: boolean }) => services.staff.setActive(v.id, v.active), { invalidate: [queryKeys.staff.all] });
  return (
    <Screen edges={['bottom']} onRefresh={() => void users.refetch()} refreshing={users.isRefetching}>
      <QueryView query={users}>
        {(rows) =>
          rows.map((u) => (
            <Card key={u.id} style={{ marginBottom: space.md, opacity: u.is_active ? 1 : 0.6 }}>
              <Row>
                <Avatar name={u.full_name} />
                <View style={{ flex: 1 }}>
                  <T variant="subheading">{u.full_name}</T>
                  <T variant="caption">{u.email ?? u.phone}</T>
                </View>
              </Row>
              {u.id !== me.id && (
                <View style={{ marginTop: space.md }}>
                  <Select
                    label={t('settings.changeRole')}
                    value={u.role}
                    options={(['OWNER', 'STAFF', 'CUSTOMER'] as const).map((r) => ({ value: r, label: t(`roles.${r}`) }))}
                    onChange={(role) =>
                      Alert.alert(t('settings.changeRole'), `${u.full_name}: ${t(`roles.${u.role}`)} → ${t(`roles.${role}`)}`, [
                        { text: t('common.cancel'), style: 'cancel' },
                        { text: t('common.confirm'), onPress: () => setRole.mutate({ id: u.id, role: role as UserRole }) },
                      ])
                    }
                  />
                  <Button small variant="secondary" title={u.is_active ? t('settings.deactivate') : t('settings.activate')} onPress={() => setActive.mutate({ id: u.id, active: !u.is_active })} />
                </View>
              )}
            </Card>
          ))
        }
      </QueryView>
    </Screen>
  );
}

// ---------------------------------------------------------------------
export function DesignsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe();
  const qc = useQueryClient();
  const [category, setCategory] = useState('');
  const categories = useQuery({ queryKey: queryKeys.designs.categories, queryFn: () => services.designs.categories() });
  const isOwner = me?.role === 'OWNER';
  const [adding, setAdding] = useState(false);
  // Owners also see hidden designs so they can manage them.
  const designs = useQuery({
    queryKey: [...queryKeys.designs.list(category || undefined), isOwner ? 'admin' : 'public'],
    queryFn: async () => {
      const rows = isOwner ? await services.designs.listAll() : await services.designs.list(category || undefined);
      return isOwner && category ? rows.filter((d) => d.category_id === category) : rows;
    },
  });
  const favs = useQuery({ queryKey: queryKeys.designs.favourites, queryFn: () => services.designs.favourites() });
  const favSet = new Set((favs.data ?? []).map((f) => f.design_id));
  const ta = i18n.language === 'ta';
  const toggle = async (id: string) => {
    await services.designs.toggleFavourite(id, !favSet.has(id));
    void qc.invalidateQueries({ queryKey: queryKeys.designs.favourites });
  };

  return (
    <Screen onRefresh={() => void designs.refetch()} refreshing={designs.isRefetching}>
      <Header
        title={t('designs.title')}
        subtitle={t('designs.subtitle')}
        right={isOwner ? <Button small icon="add" title={t('gallery.add')} onPress={() => setAdding(true)} /> : undefined}
      />
      {isOwner && <AddDesignSheet open={adding} onClose={() => setAdding(false)} />}
      <Chips
        value={category}
        onChange={setCategory}
        options={[{ value: '', label: t('designs.allCategories') }, ...(categories.data ?? []).map((c) => ({ value: c.id, label: ta ? c.name_ta : c.name_en }))]}
      />
      <View style={{ marginTop: space.md, gap: space.md }}>
        <QueryView query={designs} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('designs.empty')} icon="color-palette-outline" />}>
          {(rows) =>
            rows.map((d) => {
              const img = d.image_paths[0] ? services.designs.publicUrl(d.image_paths[0]) : null;
              const title = ta && d.title_ta ? d.title_ta : d.title;
              return (
                <Card key={d.id} style={{ padding: 0, overflow: 'hidden' }}>
                  {img ? (
                    <Image source={{ uri: img }} style={{ width: '100%', aspectRatio: 4 / 3 }} accessibilityLabel={title} />
                  ) : (
                    <View style={{ aspectRatio: 16 / 9, backgroundColor: colors.wood, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                      <Ionicons name="image-outline" size={30} color={colors.beige} />
                      <T variant="caption" color={colors.beige}>
                        {t('designs.demoNotice')}
                      </T>
                    </View>
                  )}
                  <View style={{ padding: space.lg }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <T variant="eyebrow">{ta ? d.category?.name_ta : d.category?.name_en}</T>
                      <Row>
                        {isOwner && !d.is_published && <Badge tone="neutral" label={t('gallery.hidden')} />}
                        {d.is_demo && <Badge tone="warning" label={t('common.demo')} />}
                      </Row>
                    </Row>
                    <T variant="subheading" style={{ marginTop: 4 }}>
                      {title}
                    </T>
                    <T variant="caption">{ta && d.description_ta ? d.description_ta : d.description}</T>
                    {d.dimensions ? <T variant="caption">{t('designs.dimensions')}: {d.dimensions}</T> : null}
                    {d.material_info ? <T variant="caption">{t('designs.material')}: {d.material_info}</T> : null}
                    {d.price_estimate_min != null && (
                      <T variant="label" style={{ marginTop: 4 }}>
                        {t('designs.priceEstimate')}: {formatINR(d.price_estimate_min, { compact: true })}
                        {d.price_estimate_max != null ? ` – ${formatINR(d.price_estimate_max, { compact: true })}` : ''}
                      </T>
                    )}
                    <Row style={{ marginTop: space.md }}>
                      {me?.role === 'CUSTOMER' && (
                        <Button small style={{ flex: 1 }} title={t('designs.enquire')} onPress={() => router.push(`/enquiries/new?design=${d.id}`)} />
                      )}
                      <Pressable onPress={() => void toggle(d.id)} accessibilityRole="button" accessibilityLabel={t('designs.favourite')} accessibilityState={{ selected: favSet.has(d.id) }} style={{ padding: 10 }}>
                        <Ionicons name={favSet.has(d.id) ? 'heart' : 'heart-outline'} size={24} color={favSet.has(d.id) ? colors.danger : colors.muted} />
                      </Pressable>
                      <Pressable onPress={() => void Linking.openURL(whatsappShareLink(`${title} – Triple Dot WoodCraft`))} accessibilityRole="button" accessibilityLabel={t('common.share')} style={{ padding: 10 }}>
                        <Ionicons name="logo-whatsapp" size={24} color={colors.whatsapp} />
                      </Pressable>
                    </Row>
                    {isOwner && <DesignOwnerActions id={d.id} published={d.is_published} imagePaths={d.image_paths} />}
                  </View>
                </Card>
              );
            })
          }
        </QueryView>
      </View>
    </Screen>
  );
}

// ---------------------------------------------------------------------
// Staff-only tabs
// ---------------------------------------------------------------------
export function StaffTasksScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const tasks = useQuery({ queryKey: queryKeys.tasks.mine, queryFn: () => services.projects.myTasks() });
  const setStatus = async (taskId: string, status: TaskStatus, expectedUpdatedAt: string, title: string) => {
    await enqueue(me.id, { kind: 'TASK_STATUS', payload: { taskId, status, expectedUpdatedAt } }, { label: `${title} → ${t(`enums.taskStatus.${status}`)}` });
    await processOutbox(me.id);
    void tasks.refetch();
  };
  return (
    <Screen onRefresh={() => void tasks.refetch()} refreshing={tasks.isRefetching}>
      <Header title={t('nav.myTasks')} right={<NotificationBell />} />
      <QueryView query={tasks} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="checkbox-outline" />}>
        {(rows) =>
          rows.map((task) => (
            <Card key={task.id} style={{ marginBottom: space.md }}>
              <T variant="subheading">{task.title}</T>
              <Pressable onPress={() => task.project && router.push(`/projects/${task.project.id}`)} accessibilityRole="link">
                <T variant="caption" color={colors.walnut}>
                  {task.project?.project_number} · {task.project?.title}
                </T>
              </Pressable>
              {task.due_date ? <T variant="caption">{t('projects.dueDate')}: {formatDate(task.due_date, i18n.language)}</T> : null}
              <View style={{ marginTop: space.sm }}>
                <Chips value={task.status} onChange={(s: TaskStatus) => void setStatus(task.id, s, task.updated_at, task.title)} options={TASK_STATUSES.map((s) => ({ value: s, label: t(`enums.taskStatus.${s}`) }))} />
              </View>
            </Card>
          ))
        }
      </QueryView>
    </Screen>
  );
}

export function VisitsScreen() {
  const { t, i18n } = useTranslation();
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + 30 * 86400_000);
  const visits = useQuery({ queryKey: queryKeys.appointments.range(from.toISOString(), to.toISOString()), queryFn: () => services.appointments.range(from.toISOString(), to.toISOString()) });
  return (
    <Screen onRefresh={() => void visits.refetch()} refreshing={visits.isRefetching}>
      <Header title={t('nav.siteVisits')} right={<NotificationBell />} />
      <QueryView query={visits} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="calendar-outline" title={t('mobile.noVisits')} />}>
        {(rows) =>
          rows.map((a) => {
            const map = mapsLink(a.lat, a.lng, a.address);
            const tel = telLink(a.customer?.phone);
            return (
              <Card key={a.id} style={{ marginBottom: space.md }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="subheading" style={{ flex: 1 }}>
                    {a.title}
                  </T>
                  <StatusBadge status={a.status} group="appointmentStatus" />
                </Row>
                <T variant="caption">
                  {formatDateTime(a.starts_at, i18n.language)} · {t(`enums.appointmentType.${a.appointment_type}`)}
                </T>
                {a.customer ? <T variant="caption">{a.customer.full_name}</T> : null}
                {a.address ? <T variant="caption">{a.address}</T> : null}
                <Row style={{ marginTop: space.sm }}>
                  {map && <Button small variant="secondary" icon="navigate-outline" title={t('common.openMap')} onPress={() => void Linking.openURL(map)} />}
                  {tel && <Button small variant="secondary" icon="call-outline" title={t('common.call')} onPress={() => void Linking.openURL(tel)} />}
                </Row>
              </Card>
            );
          })
        }
      </QueryView>
    </Screen>
  );
}

export function MaterialRequestsScreen() {
  const { t, i18n } = useTranslation();
  const me = useMe()!;
  const [open, setOpen] = useState(false);
  const requests = useQuery({ queryKey: ['material-requests'], queryFn: () => services.materialRequests.list() });
  const assignments = useQuery({ queryKey: [...queryKeys.projects.all, 'mine'], queryFn: () => services.staff.myAssignments() });
  const form = useForm<z.input<typeof materialRequestSchema>, unknown, z.output<typeof materialRequestSchema>>({
    resolver: zodResolver(materialRequestSchema),
    defaultValues: { project_id: '', item_name: '', quantity: undefined, unit: 'nos', notes: '' },
  });
  const submit = form.handleSubmit(async (v) => {
    await enqueue(me.id, { kind: 'MATERIAL_REQUEST', payload: v }, { label: `${v.item_name} × ${v.quantity} ${v.unit}` });
    await processOutbox(me.id);
    form.reset({ project_id: v.project_id, item_name: '', quantity: undefined, unit: 'nos', notes: '' });
    setOpen(false);
    void requests.refetch();
  });
  return (
    <Screen onRefresh={() => void requests.refetch()} refreshing={requests.isRefetching}>
      <Header title={t('nav.materialRequests')} right={<Button small icon="add" title={t('mobile.requestMaterial')} onPress={() => setOpen(true)} />} />
      <Card style={{ paddingVertical: space.xs }}>
        <QueryView query={requests} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="cube-outline" />}>
          {(rows) =>
            rows.map((r, i) => (
              <View key={r.id}>
                {i > 0 && <Divider />}
                <ListItem
                  title={`${r.item_name} × ${r.quantity} ${r.unit}`}
                  subtitle={`${r.project?.title ?? ''} · ${timeAgo(r.created_at, i18n.language)}${r.response_note ? `\n${r.response_note}` : ''}`}
                  right={<Badge tone={r.status === 'APPROVED' || r.status === 'FULFILLED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'} label={r.status} />}
                />
              </View>
            ))
          }
        </QueryView>
      </Card>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('mobile.requestMaterial')}>
        <FormSelect
          control={form.control}
          name="project_id"
          label={t('nav.projects')}
          required
          options={(assignments.data ?? []).filter((a) => a.project).map((a) => ({ value: a.project!.id, label: `${a.project!.project_number} · ${a.project!.title}` }))}
        />
        <FormInput control={form.control} name="item_name" label={t('mobile.item')} required />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="quantity" label={t('mobile.quantity')} keyboardType="decimal-pad" required />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="unit" label={t('mobile.unit')} />
          </View>
        </Row>
        <FormInput control={form.control} name="notes" label={t('common.notes')} multiline />
        <Button title={t('common.save')} onPress={() => void submit()} loading={form.formState.isSubmitting} />
      </Sheet>
    </Screen>
  );
}

