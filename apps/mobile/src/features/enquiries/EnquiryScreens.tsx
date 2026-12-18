import { useState } from 'react';
import { FlatList, Image, Linking, RefreshControl, ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { convertEnquirySchema, customerEnquirySchema, enquirySchema, z } from '@woodcraft/shared-validation';
import { queryKeys, toAppError } from '@woodcraft/shared-services';
import { ENQUIRY_STATUSES } from '@woodcraft/shared-constants';
import type { EnquiryStatus } from '@woodcraft/shared-types';
import { formatDate, formatINR, telLink, timeAgo, whatsappLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAppMutation, useMe, useOptions } from '@/hooks';
import { toast } from '@/store/toast';
import { compressImage } from '@/services/media';
import {
  Button,
  Card,
  Chips,
  Divider,
  EmptyState,
  ErrorState,
  Header,
  IconButton,
  ListItem,
  LoadingList,
  QueryView,
  Row,
  Screen,
  Select,
  Sheet,
  StatusBadge,
  T,
} from '@/components/ui';
import { FormInput, FormSelect } from '@/components/form';
import { colors, radius, space } from '@/theme';

export function EnquiryListScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const isCustomer = me.role === 'CUSTOMER';
  const [status, setStatus] = useState<string>('');
  const list = useInfiniteQuery({
    queryKey: queryKeys.enquiries.list({ status, infinite: true }),
    queryFn: ({ pageParam }) => services.enquiries.list({ page: pageParam, pageSize: 25, status: status || undefined }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.count ? last.page + 1 : undefined),
  });
  const rows = list.data?.pages.flatMap((p) => p.rows) ?? [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }} edges={['top']}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg }}>
        <Header
          title={isCustomer ? t('nav.myEnquiries') : t('enquiries.title')}
          right={me.role !== 'STAFF' ? <Button small title={t('common.add')} icon="add" onPress={() => router.push('/enquiries/new')} /> : undefined}
        />
        {!isCustomer && (
          <View style={{ marginBottom: space.md }}>
            <Chips
              value={status}
              onChange={setStatus}
              options={[{ value: '', label: t('common.all') }, ...ENQUIRY_STATUSES.map((s) => ({ value: s, label: t(`enums.enquiryStatus.${s}`) }))]}
            />
          </View>
        )}
      </View>
      {list.isPending ? (
        <View style={{ padding: space.lg }}>
          <LoadingList />
        </View>
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 40 }}
          ItemSeparatorComponent={Divider}
          refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={colors.gold} />}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
          ListEmptyComponent={<EmptyState title={isCustomer ? t('enquiries.customerEmpty') : t('enquiries.empty')} icon="chatbubbles-outline" />}
          renderItem={({ item: e }) => (
            <ListItem
              title={isCustomer ? t(`enums.projectType.${e.project_type}`) : `${e.customer?.full_name ?? ''} · ${t(`enums.projectType.${e.project_type}`)}`}
              subtitle={`${e.enquiry_number} · ${timeAgo(e.created_at, i18n.language)}\n${e.description}`}
              right={<StatusBadge status={e.status} group="enquiryStatus" />}
              onPress={isCustomer ? undefined : () => router.push(`/enquiries/${e.id}`)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

export function EnquiryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const isOwner = me.role === 'OWNER';
  const opts = useOptions();
  const [convertOpen, setConvertOpen] = useState(false);
  const query = useQuery({ queryKey: queryKeys.enquiries.detail(id), queryFn: () => services.enquiries.get(id) });
  const team = useQuery({ queryKey: queryKeys.staff.team, queryFn: () => services.staff.team(), enabled: isOwner });
  const photos = query.data?.files ?? [];
  const urls = useQuery({
    queryKey: ['enquiry-files', photos.map((f) => f.storage_path)],
    queryFn: () => services.files.signedUrls('enquiry-files', photos.map((f) => f.storage_path)),
    enabled: photos.length > 0,
    staleTime: 30 * 60_000,
  });
  const update = useAppMutation((patch: { status?: EnquiryStatus; assigned_to?: string | null }) => services.enquiries.update(id, patch), {
    invalidate: [queryKeys.enquiries.all, queryKeys.dashboard],
  });
  const convertForm = useForm<z.input<typeof convertEnquirySchema>, unknown, z.output<typeof convertEnquirySchema>>({ resolver: zodResolver(convertEnquirySchema) });
  const convert = useAppMutation((v: z.output<typeof convertEnquirySchema>) => services.enquiries.convertToProject(id, v), {
    invalidate: [queryKeys.enquiries.all, queryKeys.projects.all, queryKeys.dashboard],
    onSuccess: (projectId) => {
      setConvertOpen(false);
      router.replace(`/projects/${projectId}`);
    },
  });

  return (
    <Screen edges={[]} onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <QueryView query={query}>
        {(e) => {
          const locked = e.status === 'CONVERTED';
          return (
            <>
              <Stack.Screen options={{ title: e.enquiry_number }} />
              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="heading" style={{ flex: 1 }}>
                    {t(`enums.projectType.${e.project_type}`)}
                  </T>
                  <StatusBadge status={e.status} group="enquiryStatus" />
                </Row>
                <T variant="caption">{formatDate(e.created_at, i18n.language)}</T>
                <T style={{ marginTop: space.md }}>{e.description}</T>
                <View style={{ marginTop: space.md, gap: 4 }}>
                  {e.budget != null && <T variant="caption">{t('enquiries.budget')}: {formatINR(e.budget)}</T>}
                  {e.preferred_date && <T variant="caption">{t('enquiries.preferredDate')}: {formatDate(e.preferred_date, i18n.language)}</T>}
                  {e.site_address && <T variant="caption">{t('enquiries.siteAddress')}: {e.site_address}</T>}
                </View>
                {photos.length > 0 && (
                  <ScrollView horizontal style={{ marginTop: space.md }} contentContainerStyle={{ gap: space.sm }}>
                    {photos.map((f) =>
                      urls.data?.[f.storage_path] ? (
                        <Image key={f.id} source={{ uri: urls.data[f.storage_path] }} style={{ width: 120, height: 90, borderRadius: radius.sm }} accessibilityLabel={f.file_name} />
                      ) : null,
                    )}
                  </ScrollView>
                )}
              </Card>

              <Card style={{ marginTop: space.md }}>
                <T variant="eyebrow">{t('enquiries.customer')}</T>
                <T variant="subheading" style={{ marginTop: 4 }}>
                  {e.customer?.full_name}
                </T>
                <T variant="caption">{e.customer?.phone}</T>
                <Row style={{ marginTop: space.md }}>
                  {telLink(e.customer?.phone) && <Button small variant="secondary" icon="call-outline" title={t('common.call')} onPress={() => void Linking.openURL(telLink(e.customer?.phone)!)} />}
                  {whatsappLink(e.customer?.phone) && (
                    <Button small variant="whatsapp" icon="logo-whatsapp" title={t('common.whatsapp')} onPress={() => void Linking.openURL(whatsappLink(e.customer?.phone)!)} />
                  )}
                </Row>
              </Card>

              {!locked && (
                <Card style={{ marginTop: space.md }}>
                  <Select label={t('enquiries.updateStatus')} value={e.status} options={opts.editableEnquiryStatuses} onChange={(v) => update.mutate({ status: v as EnquiryStatus })} />
                  {isOwner && (
                    <Select
                      label={t('enquiries.assignedTo')}
                      value={e.assigned_to ?? ''}
                      placeholder={t('enquiries.unassigned')}
                      options={(team.data ?? []).map((p) => ({ value: p.id, label: p.full_name }))}
                      onChange={(v) => update.mutate({ assigned_to: v || null })}
                    />
                  )}
                  {isOwner && e.status !== 'REJECTED' && (
                    <Button
                      variant="accent"
                      icon="arrow-forward-circle-outline"
                      title={t('enquiries.convert')}
                      onPress={() => {
                        convertForm.reset({ title: `${t(`enums.projectType.${e.project_type}`)} – ${e.customer?.full_name ?? ''}`, budget: e.budget ?? '' });
                        setConvertOpen(true);
                      }}
                    />
                  )}
                </Card>
              )}
              {locked && e.converted_project_id && (
                <Button style={{ marginTop: space.md }} variant="secondary" title={`${t('enquiries.converted')} →`} onPress={() => router.push(`/projects/${e.converted_project_id}`)} />
              )}
            </>
          );
        }}
      </QueryView>

      <Sheet open={convertOpen} onClose={() => setConvertOpen(false)} title={t('enquiries.convert')}>
        <FormInput control={convertForm.control} name="title" label={t('enquiries.projectTitle')} required />
        <FormInput control={convertForm.control} name="start_date" label={`${t('projects.startDate')} (YYYY-MM-DD)`} placeholder="2027-01-15" />
        <FormInput control={convertForm.control} name="expected_completion_date" label={`${t('projects.expectedCompletion')} (YYYY-MM-DD)`} placeholder="2027-02-28" />
        <FormInput control={convertForm.control} name="budget" label={t('projects.budget')} keyboardType="numeric" />
        <Button variant="accent" title={t('enquiries.convert')} loading={convert.isPending} onPress={convertForm.handleSubmit((v) => convert.mutate(v))} />
      </Sheet>
    </Screen>
  );
}

type PickedPhoto = { uri: string; name: string; mime: string };

/** Owner/staff capture for a customer; customers submit for themselves with reference photos. */
export function EnquiryFormScreen() {
  const { t } = useTranslation();
  const me = useMe()!;
  return me.role === 'CUSTOMER' ? <CustomerEnquiryForm /> : <TeamEnquiryForm />;
}

function TeamEnquiryForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const opts = useOptions();
  const customers = useQuery({ queryKey: queryKeys.customers.options, queryFn: () => services.customers.options() });
  const form = useForm<z.input<typeof enquirySchema>, unknown, z.output<typeof enquirySchema>>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { customer_id: '', project_type: 'WARDROBES', source: 'PHONE', description: '' },
  });
  const save = useAppMutation((v: z.output<typeof enquirySchema>) => services.enquiries.create(v), {
    invalidate: [queryKeys.enquiries.all, queryKeys.dashboard],
    onSuccess: (e) => router.replace(`/enquiries/${e.id}`),
  });
  return (
    <Screen edges={['bottom']}>
      <FormSelect
        control={form.control}
        name="customer_id"
        label={t('enquiries.customer')}
        required
        options={(customers.data ?? []).map((c) => ({ value: c.id, label: `${c.full_name}${c.phone ? ` · ${c.phone}` : ''}` }))}
      />
      <FormSelect control={form.control} name="project_type" label={t('enquiries.projectType')} options={opts.projectTypes} />
      <FormSelect
        control={form.control}
        name="source"
        label={t('enquiries.source')}
        options={(['PHONE', 'WALK_IN', 'WHATSAPP', 'REFERRAL', 'WEB', 'APP'] as const).map((s) => ({ value: s, label: t(`enquiries.sources.${s}`) }))}
      />
      <FormInput control={form.control} name="description" label={t('enquiries.description')} multiline required />
      <FormInput control={form.control} name="budget" label={t('enquiries.budget')} keyboardType="numeric" />
      <FormInput control={form.control} name="site_address" label={t('enquiries.siteAddress')} />
      <Button title={t('common.save')} loading={save.isPending} onPress={form.handleSubmit((v) => save.mutate(v))} />
    </Screen>
  );
}

function CustomerEnquiryForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const opts = useOptions();
  const me = useMe()!;
  const { design } = useLocalSearchParams<{ design?: string }>();
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const mine = useQuery({ queryKey: ['customers', 'mine'], queryFn: () => services.customers.mine() });
  const form = useForm<z.input<typeof customerEnquirySchema>, unknown, z.output<typeof customerEnquirySchema>>({
    resolver: zodResolver(customerEnquirySchema),
    defaultValues: { project_type: 'WARDROBES', description: '', design_id: design ?? '' },
  });

  const pick = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return toast.error(t('mobile.permissionDenied'));
    const res = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 6, quality: 0.8 });
    if (res.canceled) return;
    const compressed = await Promise.all(res.assets.map((a) => compressImage(a.uri)));
    setPhotos((p) => [...p, ...compressed.map((uri, i) => ({ uri, name: res.assets[i]?.fileName ?? `photo-${Date.now()}-${i}.jpg`, mime: 'image/jpeg' }))].slice(0, 8));
  };

  const submit = useAppMutation(
    async (v: z.output<typeof customerEnquirySchema>) => {
      if (!mine.data) throw new Error(t('errors.notFound'));
      const enquiry = await services.enquiries.submitAsCustomer(mine.data.id, v);
      for (const p of photos) {
        try {
          const body = await new File(p.uri).arrayBuffer();
          await services.files.uploadEnquiryFile(me.business_id, enquiry.id, body, { fileName: p.name.replace(/\.\w+$/, '.jpg'), mimeType: p.mime, sizeBytes: body.byteLength });
        } catch (e) {
          toast.error(`${p.name}: ${toAppError(e).message}`);
        }
      }
      return enquiry;
    },
    { invalidate: [queryKeys.enquiries.all], success: t('enquiries.submitted'), onSuccess: () => router.back() },
  );

  return (
    <Screen edges={['bottom']}>
      <FormSelect control={form.control} name="project_type" label={t('enquiries.projectType')} options={opts.projectTypes} />
      <FormInput control={form.control} name="description" label={t('enquiries.description')} multiline required />
      <FormInput control={form.control} name="budget" label={t('enquiries.budget')} keyboardType="numeric" />
      <FormInput control={form.control} name="site_address" label={t('enquiries.siteAddress')} />
      <T variant="label" style={{ marginBottom: 6 }}>
        {t('enquiries.referencePhotos')}
      </T>
      <Row style={{ marginBottom: space.md }}>
        <Button small variant="secondary" icon="camera-outline" title={t('mobile.takePhoto')} onPress={() => void pick(true)} />
        <Button small variant="secondary" icon="images-outline" title={t('mobile.chooseFromGallery')} onPress={() => void pick(false)} />
      </Row>
      {photos.length > 0 && (
        <ScrollView horizontal contentContainerStyle={{ gap: space.sm, marginBottom: space.lg }}>
          {photos.map((p, i) => (
            <View key={p.uri}>
              <Image source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: radius.sm }} accessibilityLabel={p.name} />
              <View style={{ position: 'absolute', top: -6, right: -6 }}>
                <IconButton icon="close-circle" color={colors.danger} label={t('common.delete')} onPress={() => setPhotos((ps) => ps.filter((_, j) => j !== i))} />
              </View>
            </View>
          ))}
        </ScrollView>
      )}
      <Button title={t('enquiries.submit')} loading={submit.isPending} disabled={mine.isPending} onPress={form.handleSubmit((v) => submit.mutate(v))} />
    </Screen>
  );
}
