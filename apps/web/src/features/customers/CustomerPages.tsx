import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { MapPin, MessageCircle, Pencil, Phone, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import { customerSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import { formatDate, formatINR, mapsLink, telLink, whatsappLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAppMutation } from '@/hooks/useAppMutation';
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  DescriptionList,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  QueryState,
  StatusBadge,
  Table,
  Tabs,
  Td,
  Textarea,
  Th,
} from '@/components/ui';

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function CustomerListPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? 1);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounced(search);
  const listParams = { page, search: q };
  const query = useQuery({
    queryKey: queryKeys.customers.list(listParams),
    queryFn: () => services.customers.list(listParams),
    placeholderData: (prev) => prev,
  });

  useEffect(() => {
    setParams((p) => {
      if (q) p.set('q', q);
      else p.delete('q');
      return p;
    });
  }, [q, setParams]);

  return (
    <div className="animate-in">
      <PageHeader
        title={t('customers.title')}
        actions={
          <ButtonLink to="/owner/customers/new" icon={<Plus className="size-4" />}>
            {t('customers.add')}
          </ButtonLink>
        }
      />
      <Card>
        <div className="border-b border-line/70 p-4">
          <label className="relative block max-w-md">
            <span className="sr-only">{t('common.search')}</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setParams((p) => {
                  p.delete('page');
                  return p;
                });
              }}
              placeholder={t('customers.searchPlaceholder')}
              className="h-11 w-full rounded-xl border border-line bg-cream/40 pl-10 pr-3 text-[15px] focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/15"
            />
          </label>
        </div>
        <QueryState
          query={query}
          isEmpty={(d) => d.rows.length === 0}
          empty={
            <EmptyState
              title={q ? t('common.emptyTitle') : t('customers.empty')}
              action={!q && <ButtonLink to="/owner/customers/new">{t('customers.add')}</ButtonLink>}
            />
          }
        >
          {(data) => (
            <>
              {/* Mobile cards */}
              <ul className="divide-y divide-line/70 md:hidden">
                {data.rows.map((c) => (
                  <li key={c.id}>
                    <Link to={`/owner/customers/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-cream">
                      <Avatar name={c.full_name} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{c.full_name}</p>
                        <p className="truncate text-sm text-muted">
                          {c.customer_code} · {c.phone ?? c.email ?? '—'}
                        </p>
                      </div>
                      {c.city && <span className="text-xs text-muted">{c.city}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              {/* Desktop table */}
              <div className="hidden md:block">
                <Table>
                  <thead>
                    <tr>
                      <Th>{t('customers.fullName')}</Th>
                      <Th>{t('customers.code')}</Th>
                      <Th>{t('customers.phone')}</Th>
                      <Th>{t('customers.city')}</Th>
                      <Th>{t('customers.createdAt')}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((c) => (
                      <tr key={c.id} className="hover:bg-cream/50">
                        <Td>
                          <Link to={`/owner/customers/${c.id}`} className="flex items-center gap-3 font-medium hover:text-walnut">
                            <Avatar name={c.full_name} size={34} />
                            {c.full_name}
                            {c.profile_id && <UserCheck className="size-4 text-forest" aria-label={t('customers.hasAccount')} />}
                          </Link>
                        </Td>
                        <Td className="font-mono text-xs text-muted">{c.customer_code}</Td>
                        <Td>{c.phone ?? '—'}</Td>
                        <Td>{c.city ?? '—'}</Td>
                        <Td className="text-muted">{formatDate(c.created_at, i18n.language)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
              <Pagination
                page={data.page}
                pageSize={data.pageSize}
                count={data.count}
                onPage={(p) =>
                  setParams((prev) => {
                    prev.set('page', String(p));
                    return prev;
                  })
                }
              />
            </>
          )}
        </QueryState>
      </Card>
    </div>
  );
}

type CustomerForm = z.input<typeof customerSchema>;

export function CustomerFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const existing = useQuery({ queryKey: queryKeys.customers.detail(id ?? ''), queryFn: () => services.customers.get(id!), enabled: isEdit });
  const form = useForm<CustomerForm, unknown, z.output<typeof customerSchema>>({ resolver: zodResolver(customerSchema) });
  const { errors } = form.formState;

  useEffect(() => {
    if (existing.data) {
      const c = existing.data;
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
        notes: c.notes ?? '',
      });
    }
  }, [existing.data, form]);

  const save = useAppMutation((v: z.output<typeof customerSchema>) => (isEdit ? services.customers.update(id!, v) : services.customers.create(v)), {
    invalidate: [queryKeys.customers.all, queryKeys.dashboard],
    onSuccess: (c) => navigate(`/owner/customers/${c.id}`, { replace: true }),
  });

  return (
    <div className="animate-in">
      <PageHeader title={isEdit ? t('customers.edit') : t('customers.add')} back={isEdit ? `/owner/customers/${id}` : '/owner/customers'} />
      <Card className="max-w-3xl">
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-5 p-5 sm:p-7" noValidate>
          <Input label={t('customers.fullName')} required autoComplete="name" error={errors.full_name?.message} {...form.register('full_name')} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label={t('customers.phone')} type="tel" inputMode="tel" error={errors.phone?.message} {...form.register('phone')} />
            <Input label={t('customers.altPhone')} type="tel" inputMode="tel" error={errors.alt_phone?.message} {...form.register('alt_phone')} />
          </div>
          <Input label={t('customers.email')} type="email" error={errors.email?.message} {...form.register('email')} />
          <Input label={t('customers.address')} error={errors.address_line?.message} {...form.register('address_line')} />
          <div className="grid gap-5 sm:grid-cols-3">
            <Input label={t('customers.city')} error={errors.city?.message} {...form.register('city')} />
            <Input label={t('customers.state')} error={errors.state?.message} {...form.register('state')} />
            <Input label={t('customers.postalCode')} inputMode="numeric" maxLength={6} error={errors.postal_code?.message} {...form.register('postal_code')} />
          </div>
          <Input label={t('customers.siteLocation')} error={errors.site_location?.message} {...form.register('site_location')} />
          <Textarea label={t('customers.notes')} error={errors.notes?.message} {...form.register('notes')} />
          <div className="flex justify-end gap-2 pt-2">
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

export function CustomerDetailPage() {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'projects' | 'enquiries' | 'quotations' | 'invoices' | 'payments'>('projects');
  const [confirm, setConfirm] = useState(false);
  const customer = useQuery({ queryKey: queryKeys.customers.detail(id), queryFn: () => services.customers.get(id) });
  const history = useQuery({ queryKey: [...queryKeys.customers.detail(id), 'history'], queryFn: () => services.customers.history(id) });
  const archive = useAppMutation(() => services.customers.archive(id), {
    invalidate: [queryKeys.customers.all, queryKeys.dashboard],
    success: t('common.deletedSuccess'),
    onSuccess: () => navigate('/owner/customers', { replace: true }),
  });

  return (
    <QueryState query={customer}>
      {(c) => {
        const tel = telLink(c.phone);
        const wa = whatsappLink(c.phone, `Hello ${c.full_name}, this is Triple Dot WoodCraft.`);
        const map = mapsLink(c.site_lat, c.site_lng, c.site_location ?? [c.address_line, c.city].filter(Boolean).join(', '));
        return (
          <div className="space-y-6 animate-in">
            <PageHeader
              back="/owner/customers"
              title={
                <span className="flex items-center gap-3">
                  {c.full_name}
                  {c.profile_id && <Badge tone="success">{t('customers.hasAccount')}</Badge>}
                </span>
              }
              subtitle={`${c.customer_code} · ${t('customers.createdAt')} ${formatDate(c.created_at, i18n.language)}`}
              actions={
                <>
                  {tel && (
                    <a href={tel} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium hover:border-gold">
                      <Phone className="size-4" /> {t('common.call')}
                    </a>
                  )}
                  {wa && (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1f7a4d] px-4 text-sm font-medium text-white hover:brightness-110"
                    >
                      <MessageCircle className="size-4" /> {t('common.whatsapp')}
                    </a>
                  )}
                  <ButtonLink to={`/owner/projects/new?customer=${c.id}`} variant="secondary" icon={<Plus className="size-4" />}>
                    {t('projects.new')}
                  </ButtonLink>
                  <ButtonLink to={`/owner/customers/${id}/edit`} variant="secondary" icon={<Pencil className="size-4" />}>
                    {t('common.edit')}
                  </ButtonLink>
                  <Button variant="ghost" onClick={() => setConfirm(true)} aria-label={t('customers.archive')}>
                    <Trash2 className="size-4 text-danger" />
                  </Button>
                </>
              }
            />

            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="p-6 lg:col-span-1">
                <DescriptionList
                  items={[
                    { label: t('customers.phone'), value: c.phone },
                    { label: t('customers.altPhone'), value: c.alt_phone },
                    { label: t('customers.email'), value: c.email },
                    { label: t('customers.address'), value: [c.address_line, c.city, c.state, c.postal_code].filter(Boolean).join(', ') || null },
                    {
                      label: t('customers.siteLocation'),
                      value: c.site_location ? (
                        <span>
                          {c.site_location}
                          {map && (
                            <a href={map} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-sm text-walnut hover:underline">
                              <MapPin className="size-3.5" /> {t('common.openMap')}
                            </a>
                          )}
                        </span>
                      ) : null,
                    },
                    { label: t('customers.notes'), value: c.notes ? <span className="whitespace-pre-line">{c.notes}</span> : null },
                  ]}
                />
              </Card>

              <Card className="lg:col-span-2">
                <div className="border-b border-line/70 p-3">
                  <Tabs
                    value={tab}
                    onChange={setTab}
                    tabs={[
                      { value: 'projects', label: t('customers.projectHistory') },
                      { value: 'enquiries', label: t('nav.enquiries') },
                      { value: 'quotations', label: t('customers.quotations') },
                      { value: 'invoices', label: t('customers.invoices') },
                      { value: 'payments', label: t('customers.payments') },
                    ]}
                  />
                </div>
                <QueryState query={history}>
                  {(h) => {
                    const lists = {
                      projects: h.projects.map((p) => ({
                        id: p.id,
                        to: `/owner/projects/${p.id}`,
                        title: p.title,
                        meta: p.project_number,
                        right: <StatusBadge status={p.status} group="projectStatus" />,
                      })),
                      enquiries: h.enquiries.map((e) => ({
                        id: e.id,
                        to: `/owner/enquiries/${e.id}`,
                        title: t(`enums.projectType.${e.project_type}`),
                        meta: `${e.enquiry_number} · ${formatDate(e.created_at, i18n.language)}`,
                        right: <StatusBadge status={e.status} group="enquiryStatus" />,
                      })),
                      quotations: h.quotations.map((q) => ({
                        id: q.id,
                        to: undefined,
                        title: `${q.quotation_number} v${q.version}`,
                        meta: formatINR(q.grand_total),
                        right: <StatusBadge status={q.status} group="quotationStatus" />,
                      })),
                      invoices: h.invoices.map((inv) => ({
                        id: inv.id,
                        to: undefined,
                        title: inv.invoice_number,
                        meta: `${formatINR(inv.grand_total)} · ${t('invoices.outstanding')} ${formatINR(inv.outstanding_amount)}`,
                        right: <StatusBadge status={inv.status} group="invoiceStatus" />,
                      })),
                      payments: h.payments.map((p) => ({
                        id: p.id,
                        to: undefined,
                        title: formatINR(p.amount),
                        meta: `${p.receipt_number} · ${formatDate(p.payment_date, i18n.language)}`,
                        right: <Badge>{t(`payments.methods.${p.method}`)}</Badge>,
                      })),
                    }[tab];
                    if (lists.length === 0) return <EmptyState />;
                    return (
                      <ul className="divide-y divide-line/70">
                        {lists.map((row) => {
                          const inner = (
                            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                              <div className="min-w-0">
                                <p className="truncate font-medium">{row.title}</p>
                                <p className="truncate text-sm text-muted">{row.meta}</p>
                              </div>
                              {row.right}
                            </div>
                          );
                          return <li key={row.id}>{row.to ? <Link to={row.to} className="block hover:bg-cream/50">{inner}</Link> : inner}</li>;
                        })}
                      </ul>
                    );
                  }}
                </QueryState>
              </Card>
            </div>

            <ConfirmDialog
              open={confirm}
              onClose={() => setConfirm(false)}
              onConfirm={() => archive.mutate(undefined)}
              title={t('customers.archive')}
              body={t('customers.archiveConfirm')}
              danger
              loading={archive.isPending}
            />
          </div>
        );
      }}
    </QueryState>
  );
}
