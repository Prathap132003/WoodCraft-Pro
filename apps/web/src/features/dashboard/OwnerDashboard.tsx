import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarClock,
  Clock,
  FileText,
  FolderOpen,
  IndianRupee,
  MessageSquareText,
  Plus,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react';
import { queryKeys } from '@woodcraft/shared-services';
import { formatINR, timeAgo } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { Card, ErrorState, Skeleton, cx } from '@/components/ui';

function BigStat({ label, value, icon, to }: { label: string; value: ReactNode; icon: ReactNode; to?: string }) {
  const body = (
    <div className="card flex h-full items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <span className="icon-badge-soft size-14">{icon}</span>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-bold tabular-nums tracking-tight text-wood">{value}</p>
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function MiniStat({ label, value, icon, tone }: { label: string; value: ReactNode; icon: ReactNode; tone?: 'danger' }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface/80 px-4 py-3">
      <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-full', tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-gold-soft text-walnut')}>{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted">{label}</p>
        <p className="font-semibold tabular-nums text-wood">{value}</p>
      </div>
    </div>
  );
}

export function OwnerDashboard() {
  const { t, i18n } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const stats = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => services.dashboard.ownerStats() });
  const financials = useQuery({ queryKey: queryKeys.financials(6), queryFn: () => services.dashboard.monthlyFinancials(6) });
  const enquiries = useQuery({ queryKey: queryKeys.enquiries.recent, queryFn: () => services.enquiries.recent(5) });
  const updates = useQuery({ queryKey: queryKeys.projects.latestUpdates, queryFn: () => services.projects.latestUpdates(6) });
  const s = stats.data;
  const monthLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(i18n.language === 'ta' ? 'ta-IN' : 'en-IN', { month: 'short' });

  // Recent activity = latest project updates + new enquiries, newest first.
  const activities = [
    ...(updates.data ?? []).map((u) => ({ id: `u-${u.id}`, at: u.created_at, text: `${u.project?.title ?? ''} – ${u.message}`, to: `/owner/projects/${u.project_id}` })),
    ...(enquiries.data ?? []).map((e) => ({
      id: `e-${e.id}`,
      at: e.created_at,
      text: `${t('enquiries.new')}: ${e.customer?.full_name ?? ''} · ${t(`enums.projectType.${e.project_type}`)}`,
      to: `/owner/enquiries/${e.id}`,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  const quick = [
    { to: '/owner/customers/new', label: t('dashboard.addCustomer'), icon: Users },
    { to: '/owner/projects/new', label: t('dashboard.createProject'), icon: Briefcase },
    { to: '/owner/enquiries/new', label: t('enquiries.new'), icon: MessageSquareText },
  ];

  return (
    <div className="space-y-6 animate-in">
      {/* Welcome banner */}
      <section className="card relative overflow-hidden">
        <div className="grid min-h-48 md:grid-cols-[1fr_1.3fr]">
          <div className="relative z-10 flex flex-col justify-center p-7 sm:p-9">
            <h1 className="font-display text-3xl font-bold text-wood sm:text-4xl">{t('brand.welcomeBack', { name: profile.full_name.split(' ')[0] })}</h1>
            <p className="mt-2 text-muted">{t('brand.welcomeSub')}</p>
            <span className="mt-4 block h-0.5 w-16 rounded bg-caramel" aria-hidden />
            <div className="mt-5 flex flex-wrap gap-2">
              {quick.map((q) => (
                <Link key={q.to} to={q.to} className="inline-flex items-center gap-2 rounded-full bg-walnut px-4 py-2 text-sm font-medium text-cream shadow-sm transition hover:bg-wood">
                  <Plus className="size-4" aria-hidden />
                  {q.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="relative hidden md:block">
            <img src="/brand/interiors/living-wide.webp" alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/30 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-l from-wood/70 via-transparent to-transparent" />
            <div className="absolute right-6 top-1/2 -translate-y-1/2 text-right text-cream">
              <p className="font-display text-2xl italic">“{t('brand.quote')}”</p>
              <p className="text-sm text-cream/85">{t('brand.quoteSub')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Headline stats */}
      {stats.isError ? (
        <Card>
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        </Card>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={stats.isPending}>
          {!s ? (
            Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 rounded-[var(--radius-card)]" />)
          ) : (
            <>
              <BigStat label={t('dashboard.totalCustomers')} value={s.total_customers} icon={<Users className="size-6" />} to="/owner/customers" />
              <BigStat label={t('dashboard.totalProjects')} value={s.total_projects} icon={<FolderOpen className="size-6" />} to="/owner/projects" />
              <BigStat label={t('brand.totalEnquiries')} value={s.total_enquiries ?? 0} icon={<MessageSquareText className="size-6" />} to="/owner/enquiries" />
              <BigStat label={t('brand.totalRevenue')} value={formatINR(s.payments_received, { compact: true })} icon={<IndianRupee className="size-6" />} />
            </>
          )}
        </section>
      )}
      {s && (
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <MiniStat label={t('dashboard.monthlyRevenue')} value={formatINR(s.monthly_revenue, { compact: true })} icon={<IndianRupee className="size-4" />} />
          <MiniStat label={t('dashboard.monthlyExpenses')} value={formatINR(s.monthly_expenses, { compact: true })} icon={<Wallet className="size-4" />} />
          <MiniStat label={t('dashboard.outstanding')} value={formatINR(s.outstanding_payments, { compact: true })} icon={<Receipt className="size-4" />} />
          <MiniStat label={t('dashboard.activeProjects')} value={s.active_projects} icon={<Briefcase className="size-4" />} />
          <MiniStat label={t('dashboard.pendingEnquiries')} value={s.pending_enquiries} icon={<MessageSquareText className="size-4" />} />
          <MiniStat label={t('dashboard.pendingQuotations')} value={`${s.pending_quotations} · ${formatINR(s.quotation_value, { compact: true })}`} icon={<FileText className="size-4" />} />
          <MiniStat label={t('dashboard.upcomingAppointments')} value={s.upcoming_appointments} icon={<CalendarClock className="size-4" />} />
          <MiniStat label={t('dashboard.lowStock')} value={s.low_stock_items} icon={<AlertTriangle className="size-4" />} tone={s.low_stock_items > 0 ? 'danger' : undefined} />
        </section>
      )}

      <section className="grid gap-6 xl:grid-cols-[1.35fr_1fr_0.9fr]">
        {/* Sales overview */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-wood">
              <BarChart3 className="size-5" /> {t('brand.salesOverview')}
            </h2>
            <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">{t('brand.lastSixMonths')}</span>
          </div>
          <div className="h-64">
            {financials.isPending ? (
              <Skeleton className="h-full" />
            ) : financials.isError ? (
              <ErrorState error={financials.error} onRetry={() => financials.refetch()} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={(financials.data ?? []).map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ left: 4, right: 8, top: 10 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8a5a33" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#8a5a33" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#ecdcc8" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#87705f', fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={60} tick={{ fill: '#87705f', fontSize: 12 }} tickFormatter={(v: number) => formatINR(v, { compact: true })} />
                  <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ borderRadius: 12, borderColor: '#ecdcc8', background: '#fffcf8' }} />
                  <Area type="monotone" dataKey="revenue" name={t('dashboard.revenue')} stroke="#6b4429" strokeWidth={2.5} fill="url(#rev)" dot={{ r: 3, fill: '#6b4429' }} />
                  <Area type="monotone" dataKey="expenses" name={t('dashboard.expenses')} stroke="#c9965f" strokeWidth={2} strokeDasharray="5 4" fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Recent activities */}
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-wood">
            <Clock className="size-5" /> {t('brand.recentActivities')}
          </h2>
          {updates.isPending || enquiries.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : activities.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">{t('dashboard.noData')}</p>
          ) : (
            <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">
              {activities.map((a) => (
                <li key={a.id} className="relative pl-6">
                  <span className="absolute left-0 top-1.5 size-[11px] rounded-full border-2 border-surface bg-walnut" aria-hidden />
                  <Link to={a.to} className="flex items-start justify-between gap-3 hover:text-walnut">
                    <span className="line-clamp-2 text-sm">{a.text}</span>
                    <span className="shrink-0 text-xs text-muted">{timeAgo(a.at, i18n.language)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Card>

        {/* Promo */}
        <Link to="/designs" className="group relative min-h-64 overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-soft)]">
          <img src="/brand/interiors/promo-room.webp" alt="" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-wood/90 via-wood/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-cream">
            <p className="font-display text-2xl font-semibold">{t('brand.promoTitle')}</p>
            <p className="text-sm text-cream/85">{t('brand.promoBody')}</p>
            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm font-medium text-walnut">
              {t('brand.viewDesigns')} <ArrowRight className="size-4" />
            </span>
          </div>
        </Link>
      </section>
    </div>
  );
}
