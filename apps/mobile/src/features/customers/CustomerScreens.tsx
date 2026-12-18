import { useEffect, useState } from 'react';
import { FlatList, Linking, RefreshControl, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { customerSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import { formatDate, formatINR, mapsLink, telLink, whatsappLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAppMutation } from '@/hooks';
import { toast } from '@/store/toast';
import {
  Avatar,
  Button,
  Card,
  Chips,
  Divider,
  EmptyState,
  ErrorState,
  Header,
  ListItem,
  LoadingList,
  QueryView,
  Row,
  Screen,
  StatusBadge,
  T,
} from '@/components/ui';
import { FormInput } from '@/components/form';
import { colors, radius, space } from '@/theme';

function useDebounced<T>(v: T, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => setD(v), ms);
    return () => clearTimeout(id);
  }, [v, ms]);
  return d;
}

/** Paginated (infinite scroll) customer list with search. */
export function CustomerListScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = useInfiniteQuery({
    queryKey: queryKeys.customers.list({ q, infinite: true }),
    queryFn: ({ pageParam }) => services.customers.list({ page: pageParam, pageSize: 25, search: q }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.count ? last.page + 1 : undefined),
  });
  const rows = list.data?.pages.flatMap((p) => p.rows) ?? [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }} edges={['top']}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg }}>
        <Header title={t('customers.title')} right={<Button small title={t('common.add')} icon="add" onPress={() => router.push('/customers/new')} />} />
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, marginBottom: space.md }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('customers.searchPlaceholder')}
            placeholderTextColor={colors.muted}
            accessibilityLabel={t('common.search')}
            style={{ flex: 1, minHeight: 48, fontSize: 16, paddingHorizontal: 8, color: colors.ink }}
          />
        </View>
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
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 40 }}
          ItemSeparatorComponent={Divider}
          refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={colors.gold} />}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<EmptyState title={q ? t('common.emptyTitle') : t('customers.empty')} icon="people-outline" />}
          renderItem={({ item: c }) => (
            <ListItem
              left={<Avatar name={c.full_name} />}
              title={c.full_name}
              subtitle={[c.customer_code, c.phone, c.city].filter(Boolean).join(' · ')}
              onPress={() => router.push(`/customers/${c.id}`)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

export function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [tab, setTab] = useState<'projects' | 'enquiries' | 'quotations' | 'invoices' | 'payments'>('projects');
  const customer = useQuery({ queryKey: queryKeys.customers.detail(id), queryFn: () => services.customers.get(id) });
  const history = useQuery({ queryKey: [...queryKeys.customers.detail(id), 'history'], queryFn: () => services.customers.history(id) });

  return (
    <Screen edges={[]} onRefresh={() => void Promise.all([customer.refetch(), history.refetch()])} refreshing={customer.isRefetching}>
      <QueryView query={customer}>
        {(c) => {
          const tel = telLink(c.phone);
          const wa = whatsappLink(c.phone, `Hello ${c.full_name}, this is Triple Dot WoodCraft.`);
          const map = mapsLink(c.site_lat, c.site_lng, c.site_location ?? [c.address_line, c.city].filter(Boolean).join(', '));
          return (
            <>
              <Stack.Screen options={{ title: c.full_name }} />
              <Card>
                <Row>
                  <Avatar name={c.full_name} size={52} />
                  <View style={{ flex: 1 }}>
                    <T variant="heading">{c.full_name}</T>
                    <T variant="caption">
                      {c.customer_code} · {t('customers.createdAt')} {formatDate(c.created_at, i18n.language)}
                    </T>
                  </View>
                </Row>
                <Row style={{ marginTop: space.lg, flexWrap: 'wrap' }}>
                  {tel && <Button small variant="secondary" icon="call-outline" title={t('common.call')} onPress={() => void Linking.openURL(tel)} />}
                  {wa && <Button small variant="whatsapp" icon="logo-whatsapp" title={t('common.whatsapp')} onPress={() => void Linking.openURL(wa)} />}
                  {map && <Button small variant="secondary" icon="map-outline" title={t('common.openMap')} onPress={() => void Linking.openURL(map)} />}
                  <Button small variant="ghost" icon="create-outline" title={t('common.edit')} onPress={() => router.push(`/customers/new?id=${c.id}`)} />
                </Row>
                <View style={{ marginTop: space.lg, gap: 6 }}>
                  {[
                    [t('customers.phone'), c.phone],
                    [t('customers.email'), c.email],
                    [t('customers.address'), [c.address_line, c.city, c.state, c.postal_code].filter(Boolean).join(', ')],
                    [t('customers.siteLocation'), c.site_location],
                    [t('customers.notes'), c.notes],
                  ]
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <View key={k}>
                        <T variant="caption">{k}</T>
                        <T>{v}</T>
                      </View>
                    ))}
                </View>
              </Card>
              <Button
                title={t('projects.new')}
                icon="add"
                variant="secondary"
                style={{ marginTop: space.md }}
                onPress={() => router.push(`/projects/new?customer=${c.id}`)}
              />
            </>
          );
        }}
      </QueryView>

      <View style={{ marginTop: space.xl }}>
        <Chips
          value={tab}
          onChange={setTab}
          options={[
            { value: 'projects', label: t('customers.projectHistory') },
            { value: 'enquiries', label: t('nav.enquiries') },
            { value: 'quotations', label: t('customers.quotations') },
            { value: 'invoices', label: t('customers.invoices') },
            { value: 'payments', label: t('customers.payments') },
          ]}
        />
      </View>
      <Card style={{ marginTop: space.md }}>
        <QueryView query={history}>
          {(h) => {
            const rows = {
              projects: h.projects.map((p) => ({ id: p.id, title: p.title, sub: p.project_number, right: <StatusBadge status={p.status} group="projectStatus" />, go: `/projects/${p.id}` })),
              enquiries: h.enquiries.map((e) => ({ id: e.id, title: t(`enums.projectType.${e.project_type}`), sub: e.enquiry_number, right: <StatusBadge status={e.status} group="enquiryStatus" />, go: `/enquiries/${e.id}` })),
              quotations: h.quotations.map((q) => ({ id: q.id, title: `${q.quotation_number} v${q.version}`, sub: formatINR(q.grand_total), right: <StatusBadge status={q.status} group="quotationStatus" />, go: null })),
              invoices: h.invoices.map((i) => ({ id: i.id, title: i.invoice_number, sub: `${formatINR(i.grand_total)} · ${t('invoices.outstanding')} ${formatINR(i.outstanding_amount)}`, right: <StatusBadge status={i.status} group="invoiceStatus" />, go: null })),
              payments: h.payments.map((p) => ({ id: p.id, title: formatINR(p.amount), sub: `${p.receipt_number} · ${formatDate(p.payment_date, i18n.language)} · ${t(`payments.methods.${p.method}`)}`, right: null, go: null })),
            }[tab];
            if (rows.length === 0) return <EmptyState />;
            return rows.map((r, i) => (
              <View key={r.id}>
                {i > 0 && <Divider />}
                <ListItem title={r.title} subtitle={r.sub} right={r.right} onPress={r.go ? () => router.push(r.go as never) : undefined} />
              </View>
            ));
          }}
        </QueryView>
      </Card>
    </Screen>
  );
}

type Form = z.input<typeof customerSchema>;

/** Create (no id) or edit (?id=) a customer. */
export function CustomerFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const [locating, setLocating] = useState(false);
  const existing = useQuery({ queryKey: queryKeys.customers.detail(id ?? ''), queryFn: () => services.customers.get(id!), enabled: !!id });
  const form = useForm<Form, unknown, z.output<typeof customerSchema>>({
    resolver: zodResolver(customerSchema),
    defaultValues: { full_name: '', phone: '', email: '', address_line: '', city: '', state: 'Tamil Nadu', postal_code: '', site_location: '', notes: '' },
  });
  const lat = form.watch('site_lat');
  const lng = form.watch('site_lng');

  useEffect(() => {
    const c = existing.data;
    if (c)
      form.reset({
        full_name: c.full_name,
        phone: c.phone ?? '',
        alt_phone: c.alt_phone ?? '',
        email: c.email ?? '',
        address_line: c.address_line ?? '',
        city: c.city ?? '',
        state: c.state ?? '',
        postal_code: c.postal_code ?? '',
        site_location: c.site_location ?? '',
        site_lat: c.site_lat,
        site_lng: c.site_lng,
        notes: c.notes ?? '',
      });
  }, [existing.data, form]);

  const save = useAppMutation((v: z.output<typeof customerSchema>) => (id ? services.customers.update(id, v) : services.customers.create(v)), {
    invalidate: [queryKeys.customers.all, queryKeys.dashboard],
    onSuccess: (c) => router.replace(`/customers/${c.id}`),
  });

  /** One-off GPS fix, only after the user taps and grants permission. */
  const useMyLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        toast.error(t('mobile.permissionDenied'));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      form.setValue('site_lat', pos.coords.latitude);
      form.setValue('site_lng', pos.coords.longitude);
      if (!form.getValues('site_location')) form.setValue('site_location', `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
      toast.success(t('mobile.locationSaved'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('errors.generic'));
    } finally {
      setLocating(false);
    }
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: id ? t('customers.edit') : t('customers.add') }} />
      <FormInput control={form.control} name="full_name" label={t('customers.fullName')} required autoComplete="name" />
      <FormInput control={form.control} name="phone" label={t('customers.phone')} keyboardType="phone-pad" />
      <FormInput control={form.control} name="alt_phone" label={t('customers.altPhone')} keyboardType="phone-pad" />
      <FormInput control={form.control} name="email" label={t('customers.email')} keyboardType="email-address" autoCapitalize="none" />
      <FormInput control={form.control} name="address_line" label={t('customers.address')} />
      <FormInput control={form.control} name="city" label={t('customers.city')} />
      <FormInput control={form.control} name="state" label={t('customers.state')} />
      <FormInput control={form.control} name="postal_code" label={t('customers.postalCode')} keyboardType="number-pad" maxLength={6} />
      <FormInput control={form.control} name="site_location" label={t('customers.siteLocation')} />
      <Button
        title={lat != null && lng != null ? `${t('mobile.locationSaved')} ✓` : t('mobile.useLocation')}
        icon="locate-outline"
        variant="secondary"
        loading={locating}
        onPress={() => void useMyLocation()}
        style={{ marginBottom: space.lg }}
      />
      <FormInput control={form.control} name="notes" label={t('customers.notes')} multiline />
      <Button title={t('common.save')} onPress={form.handleSubmit((v) => save.mutate(v))} loading={save.isPending} />
    </Screen>
  );
}
