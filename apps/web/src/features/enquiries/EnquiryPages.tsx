import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { ArrowRightCircle, ImagePlus, Plus } from 'lucide-react';
import {
  convertEnquirySchema,
  customerEnquirySchema,
  enquirySchema,
  z,
} from '@woodcraft/shared-validation';
import { queryKeys, toAppError } from '@woodcraft/shared-services';
import type { EnquiryStatus } from '@woodcraft/shared-types';
import { formatDate, formatINR, telLink, timeAgo, whatsappLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { toast } from '@/stores/toast';
import { useAppMutation } from '@/hooks/useAppMutation';
import { useOptions } from '@/hooks/useLabels';
import {
  Button,
  ButtonLink,
  Card,
  CardHeader,
  DescriptionList,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Pagination,
  QueryState,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui';

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

// ---------------------------------------------------------------------
// Owner / staff
// ---------------------------------------------------------------------
export function EnquiryListPage({ base }: { base: '/owner/enquiries' | '/staff/enquiries' }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const page = Number(params.get('page') ?? 1);
  const listParams = { page, status: status || undefined };
  const query = useQuery({ queryKey: queryKeys.enquiries.list(listParams), queryFn: () => services.enquiries.list(listParams), placeholderData: (p) => p });
  const isOwner = useAuth((s) => s.profile?.role === 'OWNER');

  return (
    <div className="animate-in">
      <PageHeader
        title={t('enquiries.title')}
        actions={
          isOwner && (
            <ButtonLink to={`${base}/new`} icon={<Plus className="size-4" />}>
              {t('enquiries.new')}
            </ButtonLink>
          )
        }
      />
      <div className="mb-4">
        <Tabs
          value={status}
          onChange={(v) => setParams(v ? { status: v } : {})}
          tabs={[
            { value: '', label: t('common.all') },
            ...(['NEW', 'CONTACTED', 'SITE_VISIT_SCHEDULED', 'QUOTATION_PENDING', 'CONVERTED', 'REJECTED'] as const).map((s) => ({
              value: s,
              label: t(`enums.enquiryStatus.${s}`),
            })),
          ]}
        />
      </div>
      <Card>
        <QueryState query={query} isEmpty={(d) => d.rows.length === 0} empty={<EmptyState title={t('enquiries.empty')} />}>
          {(data) => (
            <>
              <ul className="divide-y divide-line/70">
                {data.rows.map((e) => (
                  <li key={e.id}>
                    <Link to={`${base}/${e.id}`} className="flex flex-col gap-2 px-5 py-4 hover:bg-cream/50 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium">
                          {e.customer?.full_name} <span className="font-normal text-muted">· {t(`enums.projectType.${e.project_type}`)}</span>
                        </p>
                        <p className="line-clamp-1 text-sm text-muted">{e.description}</p>
                        <p className="mt-1 text-xs text-muted/80">
                          {e.enquiry_number} · {timeAgo(e.created_at, i18n.language)}
                          {e.budget != null && ` · ${formatINR(e.budget, { compact: true })}`}
                          {e.assignee && ` · ${e.assignee.full_name}`}
                        </p>
                      </div>
                      <StatusBadge status={e.status} group="enquiryStatus" />
                    </Link>
                  </li>
                ))}
              </ul>
              <Pagination page={data.page} pageSize={data.pageSize} count={data.count} onPage={(p) => setParams({ ...(status ? { status } : {}), page: String(p) })} />
            </>
          )}
        </QueryState>
      </Card>
    </div>
  );
}

type EnquiryForm = z.input<typeof enquirySchema>;

export function EnquiryCreatePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const opts = useOptions();
  const customers = useQuery({ queryKey: queryKeys.customers.options, queryFn: () => services.customers.options() });
  const team = useQuery({ queryKey: queryKeys.staff.team, queryFn: () => services.staff.team() });
  const form = useForm<EnquiryForm, unknown, z.output<typeof enquirySchema>>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { source: 'PHONE', project_type: 'WARDROBES' },
  });
  const { errors } = form.formState;
  const save = useAppMutation((v: z.output<typeof enquirySchema>) => services.enquiries.create(v), {
    invalidate: [queryKeys.enquiries.all, queryKeys.dashboard],
    onSuccess: (e) => navigate(`/owner/enquiries/${e.id}`, { replace: true }),
  });

  return (
    <div className="animate-in">
      <PageHeader title={t('enquiries.new')} back="/owner/enquiries" />
      <Card className="max-w-3xl">
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-5 p-5 sm:p-7" noValidate>
          <div className="flex items-end gap-2">
            <Select
              className="flex-1"
              label={t('enquiries.customer')}
              required
              placeholder="—"
              options={(customers.data ?? []).map((c) => ({ value: c.id, label: `${c.full_name}${c.phone ? ` · ${c.phone}` : ''}` }))}
              error={errors.customer_id?.message}
              {...form.register('customer_id')}
            />
            <ButtonLink to="/owner/customers/new" variant="secondary" icon={<Plus className="size-4" />}>
              {t('common.add')}
            </ButtonLink>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label={t('enquiries.projectType')} required options={opts.projectTypes} error={errors.project_type?.message} {...form.register('project_type')} />
            <Select label={t('enquiries.source')} options={opts.enquirySources} {...form.register('source')} />
          </div>
          <Textarea label={t('enquiries.description')} required error={errors.description?.message} {...form.register('description')} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label={t('enquiries.budget')} type="number" min={0} step="1000" inputMode="numeric" error={errors.budget?.message} {...form.register('budget')} />
            <Input label={t('enquiries.preferredDate')} type="date" error={errors.preferred_date?.message} {...form.register('preferred_date')} />
          </div>
          <Input label={t('enquiries.siteAddress')} error={errors.site_address?.message} {...form.register('site_address')} />
          <Select
            label={t('enquiries.assignedTo')}
            placeholder={t('enquiries.unassigned')}
            options={(team.data ?? []).map((p) => ({ value: p.id, label: `${p.full_name} (${t(`roles.${p.role}`)})` }))}
            {...form.register('assigned_to')}
          />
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

function EnquiryPhotos({ files }: { files: { id: string; storage_path: string; file_name: string }[] }) {
  const { t } = useTranslation();
  const urls = useQuery({
    queryKey: ['enquiry-files', files.map((f) => f.storage_path)],
    queryFn: () => services.files.signedUrls('enquiry-files', files.map((f) => f.storage_path)),
    enabled: files.length > 0,
    staleTime: 30 * 60 * 1000,
  });
  if (files.length === 0) return <p className="text-sm text-muted">—</p>;
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {files.map((f) => (
        <a key={f.id} href={urls.data?.[f.storage_path]} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-xl bg-beige">
          {urls.data?.[f.storage_path] && <img src={urls.data[f.storage_path]} alt={f.file_name} loading="lazy" className="size-full object-cover" />}
        </a>
      ))}
      <span className="sr-only">{t('enquiries.referencePhotos')}</span>
    </div>
  );
}

export function EnquiryDetailPage({ base }: { base: '/owner/enquiries' | '/staff/enquiries' }) {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const opts = useOptions();
  const isOwner = useAuth((s) => s.profile?.role === 'OWNER');
  const [convertOpen, setConvertOpen] = useState(false);
  const query = useQuery({ queryKey: queryKeys.enquiries.detail(id), queryFn: () => services.enquiries.get(id) });
  const team = useQuery({ queryKey: queryKeys.staff.team, queryFn: () => services.staff.team(), enabled: isOwner });

  const update = useAppMutation((patch: { status?: EnquiryStatus; assigned_to?: string | null }) => services.enquiries.update(id, patch), {
    invalidate: [queryKeys.enquiries.all, queryKeys.dashboard],
  });

  const convertForm = useForm<z.input<typeof convertEnquirySchema>, unknown, z.output<typeof convertEnquirySchema>>({
    resolver: zodResolver(convertEnquirySchema),
  });
  const convert = useAppMutation((v: z.output<typeof convertEnquirySchema>) => services.enquiries.convertToProject(id, v), {
    invalidate: [queryKeys.enquiries.all, queryKeys.projects.all, queryKeys.dashboard],
    onSuccess: (projectId) => navigate(`/owner/projects/${projectId}`),
  });

  return (
    <QueryState query={query}>
      {(e) => {
        const locked = e.status === 'CONVERTED';
        return (
          <div className="space-y-6 animate-in">
            <PageHeader
              back={base}
              title={t(`enums.projectType.${e.project_type}`)}
              subtitle={`${e.enquiry_number} · ${formatDate(e.created_at, i18n.language)}`}
              actions={
                <>
                  <StatusBadge status={e.status} group="enquiryStatus" />
                  {isOwner && !locked && e.status !== 'REJECTED' && (
                    <Button
                      variant="accent"
                      icon={<ArrowRightCircle className="size-4" />}
                      onClick={() => {
                        convertForm.reset({ title: `${t(`enums.projectType.${e.project_type}`)} – ${e.customer?.full_name ?? ''}`, budget: e.budget ?? undefined });
                        setConvertOpen(true);
                      }}
                    >
                      {t('enquiries.convert')}
                    </Button>
                  )}
                  {locked && e.converted_project_id && (
                    <ButtonLink to={`/owner/projects/${e.converted_project_id}`} variant="secondary">
                      {t('enquiries.converted')} →
                    </ButtonLink>
                  )}
                </>
              }
            />

            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="p-6 lg:col-span-2">
                <p className="whitespace-pre-line text-[15px] leading-relaxed">{e.description}</p>
                <div className="mt-6">
                  <DescriptionList
                    items={[
                      { label: t('enquiries.budget'), value: e.budget != null ? formatINR(e.budget) : null },
                      { label: t('enquiries.preferredDate'), value: e.preferred_date ? formatDate(e.preferred_date, i18n.language) : null },
                      { label: t('enquiries.siteAddress'), value: e.site_address },
                      { label: t('enquiries.source'), value: t(`enquiries.sources.${e.source}`) },
                      { label: t('nav.designs'), value: e.design?.title ?? null },
                    ]}
                  />
                </div>
                <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-muted">{t('enquiries.referencePhotos')}</h3>
                <EnquiryPhotos files={e.files ?? []} />
              </Card>

              <div className="space-y-6">
                <Card className="p-6">
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t('enquiries.customer')}</h3>
                  <p className="font-medium">{e.customer?.full_name}</p>
                  <p className="text-sm text-muted">{e.customer?.phone}</p>
                  <div className="mt-4 flex gap-2">
                    {telLink(e.customer?.phone) && (
                      <a href={telLink(e.customer?.phone)!} className="rounded-xl border border-line px-3 py-2 text-sm hover:border-gold">
                        {t('common.call')}
                      </a>
                    )}
                    {whatsappLink(e.customer?.phone) && (
                      <a href={whatsappLink(e.customer?.phone)!} target="_blank" rel="noreferrer" className="rounded-xl bg-[#1f7a4d] px-3 py-2 text-sm text-white">
                        {t('common.whatsapp')}
                      </a>
                    )}
                    {isOwner && e.customer && (
                      <Link to={`/owner/customers/${e.customer.id}`} className="rounded-xl px-3 py-2 text-sm text-walnut hover:underline">
                        {t('common.view')}
                      </Link>
                    )}
                  </div>
                </Card>

                {!locked && (
                  <Card className="space-y-4 p-6">
                    <Select
                      label={t('enquiries.updateStatus')}
                      value={e.status}
                      options={opts.editableEnquiryStatuses}
                      onChange={(ev) => update.mutate({ status: ev.target.value as EnquiryStatus })}
                      disabled={update.isPending}
                    />
                    {isOwner && (
                      <Select
                        label={t('enquiries.assignedTo')}
                        value={e.assigned_to ?? ''}
                        placeholder={t('enquiries.unassigned')}
                        options={(team.data ?? []).map((p) => ({ value: p.id, label: p.full_name }))}
                        onChange={(ev) => update.mutate({ assigned_to: ev.target.value || null })}
                        disabled={update.isPending}
                      />
                    )}
                  </Card>
                )}
              </div>
            </div>

            <Modal
              open={convertOpen}
              onClose={() => setConvertOpen(false)}
              title={t('enquiries.convert')}
              footer={
                <>
                  <Button variant="secondary" onClick={() => setConvertOpen(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button variant="accent" loading={convert.isPending} onClick={convertForm.handleSubmit((v) => convert.mutate(v))}>
                    {t('enquiries.convert')}
                  </Button>
                </>
              }
            >
              <div className="space-y-4">
                <Input label={t('enquiries.projectTitle')} required error={convertForm.formState.errors.title?.message} {...convertForm.register('title')} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label={t('projects.startDate')} type="date" {...convertForm.register('start_date')} />
                  <Input
                    label={t('projects.expectedCompletion')}
                    type="date"
                    error={convertForm.formState.errors.expected_completion_date?.message}
                    {...convertForm.register('expected_completion_date')}
                  />
                </div>
                <Input label={t('projects.budget')} type="number" min={0} {...convertForm.register('budget')} />
              </div>
            </Modal>
          </div>
        );
      }}
    </QueryState>
  );
}

// ---------------------------------------------------------------------
// Customer
// ---------------------------------------------------------------------
export function CustomerEnquiriesPage() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const [showForm, setShowForm] = useState(params.has('new') || params.has('design'));
  const query = useQuery({ queryKey: queryKeys.enquiries.list({ mine: true }), queryFn: () => services.enquiries.list({ pageSize: 50 }) });

  return (
    <div className="animate-in">
      <PageHeader
        title={t('nav.myEnquiries')}
        actions={
          !showForm && (
            <Button icon={<Plus className="size-4" />} onClick={() => setShowForm(true)}>
              {t('enquiries.new')}
            </Button>
          )
        }
      />
      {showForm && <CustomerEnquiryForm designId={params.get('design')} onDone={() => setShowForm(false)} />}
      <Card className="mt-6">
        <QueryState query={query} isEmpty={(d) => d.rows.length === 0} empty={<EmptyState title={t('enquiries.customerEmpty')} />}>
          {(data) => (
            <ul className="divide-y divide-line/70">
              {data.rows.map((e) => (
                <li key={e.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium">{t(`enums.projectType.${e.project_type}`)}</p>
                    <p className="line-clamp-2 text-sm text-muted">{e.description}</p>
                    <p className="mt-1 text-xs text-muted/80">
                      {e.enquiry_number} · {formatDate(e.created_at, i18n.language)}
                    </p>
                  </div>
                  <StatusBadge status={e.status} group="enquiryStatus" />
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
    </div>
  );
}

function CustomerEnquiryForm({ designId, onDone }: { designId: string | null; onDone: () => void }) {
  const { t } = useTranslation();
  const opts = useOptions();
  const profile = useAuth((s) => s.profile)!;
  const [photos, setPhotos] = useState<File[]>([]);
  const me = useQuery({ queryKey: ['customers', 'mine'], queryFn: () => services.customers.mine() });
  const form = useForm<z.input<typeof customerEnquirySchema>, unknown, z.output<typeof customerEnquirySchema>>({
    resolver: zodResolver(customerEnquirySchema),
    defaultValues: { project_type: 'WARDROBES', design_id: designId ?? undefined },
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (me.data?.address_line) form.setValue('site_address', [me.data.address_line, me.data.city].filter(Boolean).join(', '));
  }, [me.data, form]);

  const submit = useAppMutation(
    async (v: z.output<typeof customerEnquirySchema>) => {
      if (!me.data) throw new Error(t('errors.notFound'));
      const enquiry = await services.enquiries.submitAsCustomer(me.data.id, v);
      const failed: string[] = [];
      for (const file of photos) {
        try {
          await services.files.uploadEnquiryFile(profile.business_id, enquiry.id, file, { fileName: file.name, mimeType: file.type, sizeBytes: file.size });
        } catch (e) {
          failed.push(`${file.name}: ${toAppError(e).message}`);
        }
      }
      if (failed.length) toast.error(failed.join('\n'));
      return enquiry;
    },
    {
      invalidate: [queryKeys.enquiries.all],
      success: t('enquiries.submitted'),
      onSuccess: () => {
        form.reset();
        setPhotos([]);
        onDone();
      },
    },
  );

  return (
    <Card>
      <CardHeader title={t('enquiries.new')} />
      <form onSubmit={form.handleSubmit((v) => submit.mutate(v))} className="space-y-5 p-5 sm:p-7" noValidate>
        <Select label={t('enquiries.projectType')} required options={opts.projectTypes} error={errors.project_type?.message} {...form.register('project_type')} />
        <Textarea label={t('enquiries.description')} required error={errors.description?.message} {...form.register('description')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label={t('enquiries.budget')} type="number" min={0} step="1000" error={errors.budget?.message} {...form.register('budget')} />
          <Input label={t('enquiries.preferredDate')} type="date" error={errors.preferred_date?.message} {...form.register('preferred_date')} />
        </div>
        <Input label={t('enquiries.siteAddress')} error={errors.site_address?.message} {...form.register('site_address')} />
        <div>
          <span className="label">{t('enquiries.referencePhotos')}</span>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-cream/40 px-4 py-4 text-sm text-muted hover:border-gold">
            <ImagePlus className="size-5 text-gold" aria-hidden />
            <span>{photos.length ? photos.map((p) => p.name).join(', ') : t('projects.uploadPhotos')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                const tooBig = files.filter((f) => f.size > MAX_PHOTO_BYTES);
                if (tooBig.length) toast.error(`${tooBig.map((f) => f.name).join(', ')} > 10 MB`);
                setPhotos(files.filter((f) => f.size <= MAX_PHOTO_BYTES).slice(0, 8));
              }}
            />
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onDone}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={submit.isPending} disabled={me.isPending}>
            {t('enquiries.submit')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
