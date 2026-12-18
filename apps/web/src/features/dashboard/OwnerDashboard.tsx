import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FileText,
  IndianRupee,
  MessageSquareText,
  Plus,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { queryKeys } from '@woodcraft/shared-services';
import { PROJECT_STATUSES } from '@woodcraft/shared-constants';
import { formatINR, timeAgo } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { Card, CardHeader, EmptyState, ErrorState, Skeleton, StatusBadge, cx } from '@/components/ui';

function Stat({
  label,
  value,
  icon,
  tone = 'default',
  to,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: 'default' | 'gold' | 'forest' | 'danger';
  to?: string;
}) {
  const body = (
    <div className="card group flex h-full items-start gap-4 p-5 transition hover:shadow-[var(--shadow-lift)]">
      <div
        className={cx(
          'flex size-11 shrink-0 items-center justify-center rounded-xl',
          tone === 'gold' && 'bg-gold-soft text-walnut',
          tone === 'forest' && 'bg-forest-soft text-forest',
          tone === 'danger' && 'bg-danger-soft text-danger',
          tone === 'default' && 'bg-beige/70 text-walnut',
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 truncate text-2xl font-semibold tabular-nums tracking-tight text-wood">{value}</p>
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

const CHART_COLORS = ['#B8955A', '#304D3C', '#4A2F24', '#7A9A82', '#D9C8B0', '#8C6A4A', '#2F5470', '#C9A97A', '#9B2C2C', '#5E4B3C'];

export function OwnerDashboard() {
  const { t, i18n } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const stats = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => services.dashboard.ownerStats() });
  const financials = useQuery({ queryKey: queryKeys.financials(6), queryFn: () => services.dashboard.monthlyFinancials(6) });
  const enquiries = useQuery({ queryKey: queryKeys.enquiries.recent, queryFn: () => services.enquiries.recent(5) });
  const updates = useQuery({ queryKey: queryKeys.projects.latestUpdates, queryFn: () => services.projects.latestUpdates(6) });

  const s = stats.data;
  const monthLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(i18n.language === 'ta' ? 'ta-IN' : 'en-IN', { month: 'short' });
  const statusData = PROJECT_STATUSES.map((st) => ({ status: st, label: t(`enums.projectStatus.${st}`), count: s?.project_status?.[st] ?? 0 })).filter(
    (d) => d.count > 0,
  );

  const quick = [
    { to: '/owner/customers/new', label: t('dashboard.addCustomer'), icon: Users },
    { to: '/owner/projects/new', label: t('dashboard.createProject'), icon: Briefcase },
    { to: '/owner/enquiries/new', label: t('enquiries.new'), icon: MessageSquareText },
  ];
  return (
    <div className="space-y-8 animate-in">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">{t('dashboard.overview')}</p>
        <h1 className="mt-1 font-display text-4xl font-semibold text-wood">{t('dashboard.greeting', { name: profile.full_name.split(' ')[0] })}</h1>
      </div>

      {/* Quick actions */}
      <section aria-labelledby="qa">
        <h2 id="qa" className="sr-only">
          {t('dashboard.quickActions')}
        </h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {quick.map((q) => (
            <Link
              key={q.to}
              to={q.to}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-walnut px-4 py-2.5 text-sm font-medium text-cream shadow-sm transition hover:bg-wood"
            >
              <Plus className="size-4" aria-hidden />
              <q.icon className="size-4" aria-hidden />
              {q.label}
            </Link>
          ))}
        </div>
      </section>

      {/* KPIs */}
      {stats.isError ? (
        <Card>
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        </Card>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={stats.isPending}>
          {stats.isPending || !s ? (
            Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[92px] rounded-[var(--radius-card)]" />)
          ) : (
            <>
              <Stat label={t('dashboard.monthlyRevenue')} value={formatINR(s.monthly_revenue, { compact: true })} icon={<IndianRupee className="size-5" />} tone="forest" />
              <Stat label={t('dashboard.monthlyExpenses')} value={formatINR(s.monthly_expenses, { compact: true })} icon={<Wallet className="size-5" />} />
              <Stat label={t('dashboard.outstanding')} value={formatINR(s.outstanding_payments, { compact: true })} icon={<Receipt className="size-5" />} tone="gold" />
              <Stat label={t('dashboard.paymentsReceived')} value={formatINR(s.payments_received, { compact: true })} icon={<CheckCircle2 className="size-5" />} tone="forest" />
              <Stat label={t('dashboard.activeProjects')} value={s.active_projects} icon={<Briefcase className="size-5" />} to="/owner/projects?status=ACTIVE" />
              <Stat label={t('dashboard.pendingEnquiries')} value={s.pending_enquiries} icon={<MessageSquareText className="size-5" />} tone="gold" to="/owner/enquiries" />
              <Stat label={t('dashboard.pendingQuotations')} value={`${s.pending_quotations} · ${formatINR(s.quotation_value, { compact: true })}`} icon={<FileText className="size-5" />} />
              <Stat label={t('dashboard.totalCustomers')} value={s.total_customers} icon={<Users className="size-5" />} to="/owner/customers" />
              <Stat label={t('dashboard.completedProjects')} value={`${s.completed_projects} / ${s.total_projects}`} icon={<CheckCircle2 className="size-5" />} />
              <Stat label={t('dashboard.upcomingAppointments')} value={s.upcoming_appointments} icon={<CalendarClock className="size-5" />} />
              <Stat
                label={t('dashboard.lowStock')}
                value={s.low_stock_items}
                icon={<AlertTriangle className="size-5" />}
                tone={s.low_stock_items > 0 ? 'danger' : 'default'}
              />
            </>
          )}
        </section>
      )}

      {/* Charts */}
      <section className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title={t('dashboard.revenueVsExpenses')} />
          <div className="h-72 p-4">
            {financials.isPending ? (
              <Skeleton className="h-full" />
            ) : financials.isError ? (
              <ErrorState error={financials.error} onRetry={() => financials.refetch()} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={(financials.data ?? []).map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ left: 8, right: 8, top: 10 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#304D3C" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#304D3C" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B8955A" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#B8955A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E5D9C8" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#7A6A5E', fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={64} tick={{ fill: '#7A6A5E', fontSize: 12 }} tickFormatter={(v: number) => formatINR(v, { compact: true })} />
                  <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ borderRadius: 12, borderColor: '#E5D9C8' }} />
                  <Area type="monotone" dataKey="revenue" name={t('dashboard.revenue')} stroke="#304D3C" strokeWidth={2.5} fill="url(#rev)" />
                  <Area type="monotone" dataKey="expenses" name={t('dashboard.expenses')} stroke="#B8955A" strokeWidth={2.5} fill="url(#exp)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title={t('dashboard.projectStatus')} />
          <div className="h-72 p-4">
            {stats.isPending ? (
              <Skeleton className="h-full" />
            ) : statusData.length === 0 ? (
              <EmptyState title={t('dashboard.noData')} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis type="category" dataKey="label" width={130} tickLine={false} axisLine={false} tick={{ fill: '#2D211B', fontSize: 12 }} />
                  <Tooltip cursor={{ fill: '#F5F0E8' }} contentStyle={{ borderRadius: 12, borderColor: '#E5D9C8' }} />
                  <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={18}>
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </section>

      {/* Activity */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t('dashboard.recentEnquiries')}
            action={
              <Link to="/owner/enquiries" className="text-sm font-medium text-walnut hover:underline">
                {t('common.viewAll')}
              </Link>
            }
          />
          {enquiries.isError ? (
            <ErrorState error={enquiries.error} onRetry={() => enquiries.refetch()} />
          ) : enquiries.isPending ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : enquiries.data.length === 0 ? (
            <EmptyState title={t('enquiries.empty')} />
          ) : (
            <ul className="divide-y divide-line/70">
              {enquiries.data.map((e) => (
                <li key={e.id}>
                  <Link to={`/owner/enquiries/${e.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-cream/60">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{e.customer?.full_name}</p>
                      <p className="truncate text-sm text-muted">
                        {e.enquiry_number} · {t(`enums.projectType.${e.project_type}`)} · {timeAgo(e.created_at, i18n.language)}
                      </p>
                    </div>
                    <StatusBadge status={e.status} group="enquiryStatus" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t('dashboard.latestUpdates')} />
          {updates.isError ? (
            <ErrorState error={updates.error} onRetry={() => updates.refetch()} />
          ) : updates.isPending ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : updates.data.length === 0 ? (
            <EmptyState title={t('projects.noUpdates')} />
          ) : (
            <ul className="divide-y divide-line/70">
              {updates.data.map((u) => (
                <li key={u.id}>
                  <Link to={`/owner/projects/${u.project_id}`} className="block px-5 py-3.5 hover:bg-cream/60">
                    <p className="text-sm font-medium">{u.project?.title}</p>
                    <p className="line-clamp-2 text-sm text-muted">{u.message}</p>
                    <p className="mt-1 text-xs text-muted/80">
                      {u.author?.full_name} · {timeAgo(u.created_at, i18n.language)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
