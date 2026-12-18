import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { projectSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import { services } from '@/services/supabase';
import { useAppMutation, useOptions } from '@/hooks';
import { Button, Chips, EmptyState, ErrorState, Header, LoadingList, Screen } from '@/components/ui';
import { FormInput, FormSelect } from '@/components/form';
import { colors, space } from '@/theme';
import { ProjectCard } from './ProjectCard';

export function ProjectListScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [status, setStatus] = useState('ACTIVE');
  const list = useInfiniteQuery({
    queryKey: queryKeys.projects.list({ status, infinite: true }),
    queryFn: ({ pageParam }) => services.projects.list({ page: pageParam, pageSize: 20, status: status || undefined }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.count ? last.page + 1 : undefined),
  });
  const rows = list.data?.pages.flatMap((p) => p.rows) ?? [];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }} edges={['top']}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg }}>
        <Header title={t('projects.title')} right={<Button small icon="add" title={t('common.add')} onPress={() => router.push('/projects/new')} />} />
        <View style={{ marginBottom: space.md }}>
          <Chips
            value={status}
            onChange={setStatus}
            options={[
              { value: 'ACTIVE', label: t('dashboard.activeProjects') },
              { value: '', label: t('common.all') },
              { value: 'COMPLETED', label: t('enums.projectStatus.COMPLETED') },
              { value: 'CANCELLED', label: t('enums.projectStatus.CANCELLED') },
            ]}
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
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 40, gap: space.md }}
          refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={colors.gold} />}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
          ListEmptyComponent={<EmptyState title={t('projects.empty')} icon="briefcase-outline" />}
          renderItem={({ item }) => <ProjectCard project={item} onPress={() => router.push(`/projects/${item.id}`)} />}
        />
      )}
    </SafeAreaView>
  );
}

type Form = z.input<typeof projectSchema>;

export function ProjectFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { customer } = useLocalSearchParams<{ customer?: string }>();
  const opts = useOptions();
  const customers = useQuery({ queryKey: queryKeys.customers.options, queryFn: () => services.customers.options() });
  const form = useForm<Form, unknown, z.output<typeof projectSchema>>({
    resolver: zodResolver(projectSchema),
    defaultValues: { customer_id: customer ?? '', title: '', project_type: 'WARDROBES', status: 'PLANNING', site_address: '', budget: '' },
  });
  useEffect(() => {
    if (customer) form.setValue('customer_id', customer);
  }, [customer, form]);
  const save = useAppMutation((v: z.output<typeof projectSchema>) => services.projects.create(v), {
    invalidate: [queryKeys.projects.all, queryKeys.dashboard],
    onSuccess: (p) => router.replace(`/projects/${p.id}`),
  });
  return (
    <Screen edges={['bottom']}>
      <FormSelect
        control={form.control}
        name="customer_id"
        label={t('projects.customer')}
        required
        options={(customers.data ?? []).map((c) => ({ value: c.id, label: `${c.full_name} · ${c.customer_code}` }))}
      />
      <FormInput control={form.control} name="title" label={t('projects.projectTitle')} required />
      <FormSelect control={form.control} name="project_type" label={t('projects.type')} options={opts.projectTypes} />
      <FormSelect
        control={form.control}
        name="status"
        label={t('common.status')}
        options={opts.projectStatuses.filter((o) => o.value !== 'COMPLETED' && o.value !== 'CANCELLED')}
      />
      <FormInput control={form.control} name="description" label={t('projects.description')} multiline />
      <FormInput control={form.control} name="site_address" label={t('projects.siteAddress')} />
      <FormInput control={form.control} name="start_date" label={`${t('projects.startDate')} (YYYY-MM-DD)`} placeholder="2027-01-15" />
      <FormInput control={form.control} name="expected_completion_date" label={`${t('projects.expectedCompletion')} (YYYY-MM-DD)`} placeholder="2027-02-28" />
      <FormInput control={form.control} name="budget" label={t('projects.budget')} keyboardType="numeric" />
      <Button title={t('common.save')} loading={save.isPending} onPress={form.handleSubmit((v) => save.mutate(v))} />
    </Screen>
  );
}
