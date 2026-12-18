import { useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { CalendarDays, MapPin, Plus } from 'lucide-react';
import { projectSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import { formatDate, formatINR } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAppMutation } from '@/hooks/useAppMutation';
import { useOptions } from '@/hooks/useLabels';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  ProgressBar,
  QueryState,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui';

type ProjectRow = {
  id: string;
  project_number: string;
  title: string;
  status: string;
  progress_percent: number;
  expected_completion_date: string | null;
  site_address: string | null;
  budget: number | null;
  customer?: { full_name: string } | null;
};

export function ProjectCard({ p, to }: { p: ProjectRow; to: string }) {
  const { t, i18n } = useTranslation();
  return (
    <Link to={to} className="card group block min-w-0 p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{p.project_number}</p>
          <h3 className="mt-1 truncate text-lg font-semibold text-wood group-hover:text-walnut">{p.title}</h3>
          {p.customer && <p className="truncate text-sm text-muted">{p.customer.full_name}</p>}
        </div>
        <StatusBadge status={p.status} group="projectStatus" />
      </div>
      <div className="mt-5">
        <ProgressBar value={p.progress_percent} label={t('projects.progress')} />
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {p.expected_completion_date && (
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" aria-hidden /> {formatDate(p.expected_completion_date, i18n.language)}
          </span>
        )}
        {p.site_address && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{p.site_address}</span>
          </span>
        )}
        {p.budget != null && <span>{formatINR(p.budget, { compact: true })}</span>}
      </div>
    </Link>
  );
}

export function ProjectListPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const page = Number(params.get('page') ?? 1);
  const search = params.get('q') ?? '';
  const listParams = { page, status: status || undefined, search, pageSize: 24 };
  const query = useQuery({ queryKey: queryKeys.projects.list(listParams), queryFn: () => services.projects.list(listParams), placeholderData: (p) => p });

  return (
    <div className="animate-in">
      <PageHeader
        title={t('projects.title')}
        actions={
          <ButtonLink to="/owner/projects/new" icon={<Plus className="size-4" />}>
            {t('projects.new')}
          </ButtonLink>
        }
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={status}
          onChange={(v) => setParams(v ? { status: v } : {})}
          tabs={[
            { value: '', label: t('common.all') },
            { value: 'ACTIVE', label: t('dashboard.activeProjects') },
            { value: 'COMPLETED', label: t('enums.projectStatus.COMPLETED') },
            { value: 'CANCELLED', label: t('enums.projectStatus.CANCELLED') },
          ]}
        />
        <input
          defaultValue={search}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setParams({ ...(status ? { status } : {}), q: (e.target as HTMLInputElement).value });
          }}
          placeholder={`${t('common.search')}…`}
          aria-label={t('common.search')}
          className="h-11 rounded-xl border border-line bg-white px-3.5 text-[15px] focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/15 sm:w-72"
        />
      </div>
      <QueryState query={query} isEmpty={(d) => d.rows.length === 0} empty={<Card><EmptyState title={t('projects.empty')} /></Card>}>
        {(data) => (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.rows.map((p) => (
                <ProjectCard key={p.id} p={p} to={`/owner/projects/${p.id}`} />
              ))}
            </div>
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              count={data.count}
              onPage={(p) => setParams({ ...(status ? { status } : {}), ...(search ? { q: search } : {}), page: String(p) })}
            />
          </>
        )}
      </QueryState>
    </div>
  );
}

type ProjectForm = z.input<typeof projectSchema>;

export function ProjectFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const opts = useOptions();
  const customers = useQuery({ queryKey: queryKeys.customers.options, queryFn: () => services.customers.options() });
  const existing = useQuery({ queryKey: queryKeys.projects.detail(id ?? ''), queryFn: () => services.projects.get(id!), enabled: isEdit });
  const form = useForm<ProjectForm, unknown, z.output<typeof projectSchema>>({
    resolver: zodResolver(projectSchema),
    defaultValues: { customer_id: params.get('customer') ?? '', project_type: 'WARDROBES', status: 'PLANNING' },
  });
  const { errors } = form.formState;

  useEffect(() => {
    const p = existing.data;
    if (p)
      form.reset({
        customer_id: p.customer_id,
        title: p.title,
        project_type: p.project_type,
        description: p.description ?? '',
        site_address: p.site_address ?? '',
        start_date: p.start_date ?? '',
        expected_completion_date: p.expected_completion_date ?? '',
        budget: p.budget ?? '',
        status: p.status,
      });
  }, [existing.data, form]);

  const save = useAppMutation(
    (v: z.output<typeof projectSchema>) => {
      if (isEdit) {
        const { customer_id: _c, status: _s, ...rest } = v;
        return services.projects.update(id!, rest);
      }
      return services.projects.create(v);
    },
    {
      invalidate: [queryKeys.projects.all, queryKeys.dashboard],
      onSuccess: (p) => navigate(`/owner/projects/${p.id}`, { replace: true }),
    },
  );

  return (
    <div className="animate-in">
      <PageHeader title={isEdit ? t('projects.edit') : t('projects.new')} back={isEdit ? `/owner/projects/${id}` : '/owner/projects'} />
      <Card className="max-w-3xl">
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-5 p-5 sm:p-7" noValidate>
          <Select
            label={t('projects.customer')}
            required
            disabled={isEdit}
            placeholder="—"
            options={(customers.data ?? []).map((c) => ({ value: c.id, label: `${c.full_name} · ${c.customer_code}` }))}
            error={errors.customer_id?.message}
            {...form.register('customer_id')}
          />
          <Input label={t('projects.projectTitle')} required error={errors.title?.message} {...form.register('title')} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label={t('projects.type')} options={opts.projectTypes} {...form.register('project_type')} />
            {!isEdit && <Select label={t('common.status')} options={opts.projectStatuses.filter((o) => o.value !== 'COMPLETED' && o.value !== 'CANCELLED')} {...form.register('status')} />}
          </div>
          <Textarea label={t('projects.description')} {...form.register('description')} />
          <Input label={t('projects.siteAddress')} {...form.register('site_address')} />
          <div className="grid gap-5 sm:grid-cols-3">
            <Input label={t('projects.startDate')} type="date" error={errors.start_date?.message} {...form.register('start_date')} />
            <Input
              label={t('projects.expectedCompletion')}
              type="date"
              error={errors.expected_completion_date?.message}
              {...form.register('expected_completion_date')}
            />
            <Input label={t('projects.budget')} type="number" min={0} step="1000" error={errors.budget?.message} {...form.register('budget')} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => navigate(-1)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={save.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
