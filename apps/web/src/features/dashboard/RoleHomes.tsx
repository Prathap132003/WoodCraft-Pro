import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarClock, FileText, FolderOpen, Headset, MessageCircle, MessageSquareText, Palette, Plus, Star } from 'lucide-react';
import { queryKeys } from '@woodcraft/shared-services';
import type { TaskStatus } from '@woodcraft/shared-types';
import { TASK_STATUSES } from '@woodcraft/shared-constants';
import { formatDate, formatDateTime, formatINR, whatsappLink } from '@woodcraft/shared-utils';
import { BUSINESS_WHATSAPP, services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { useAppMutation } from '@/hooks/useAppMutation';
import { ButtonLink, Card, CardHeader, EmptyState, PageHeader, QueryState, StatusBadge, cx } from '@/components/ui';
import { ProjectCard } from '@/features/projects/ProjectPages';

export function StaffDashboard() {
  const { t, i18n } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const assignments = useQuery({ queryKey: [...queryKeys.projects.all, 'mine'], queryFn: () => services.staff.myAssignments() });
  const tasks = useQuery({ queryKey: queryKeys.tasks.mine, queryFn: () => services.projects.myTasks() });
  const appts = useQuery({ queryKey: [...queryKeys.appointments.all, 'upcoming'], queryFn: () => services.appointments.upcoming(5) });

  return (
    <div className="space-y-8 animate-in">
      <PageHeader title={t('dashboard.greeting', { name: profile.full_name.split(' ')[0] })} subtitle={t('staffHome.title')} />
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t('staffHome.assignedProjects')}</h2>
        <QueryState query={assignments} isEmpty={(d) => d.length === 0} empty={<Card><EmptyState title={t('projects.staffEmpty')} /></Card>}>
          {(rows) => (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((a) =>
                a.project ? (
                  <ProjectCard
                    key={a.id}
                    to={`/staff/projects/${a.project.id}`}
                    p={{ ...a.project, expected_completion_date: null, budget: null, customer: a.project.customer }}
                  />
                ) : null,
              )}
            </div>
          )}
        </QueryState>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={t('staffHome.openTasks')} action={<Link to="/staff/tasks" className="text-sm text-walnut hover:underline">{t('common.viewAll')}</Link>} />
          <QueryState query={tasks} isEmpty={(d) => d.length === 0} empty={<EmptyState />}>
            {(rows) => (
              <ul className="divide-y divide-line/70">
                {rows.slice(0, 6).map((task) => (
                  <li key={task.id} className="px-5 py-3.5">
                    <p className="font-medium">{task.title}</p>
                    <p className="text-sm text-muted">
                      {task.project?.title}
                      {task.due_date && ` · ${formatDate(task.due_date, i18n.language)}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Card>
        <Card>
          <CardHeader title={t('nav.siteVisits')} />
          <QueryState query={appts} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={<CalendarClock className="size-6" />} />}>
            {(rows) => (
              <ul className="divide-y divide-line/70">
                {rows.map((a) => (
                  <li key={a.id} className="px-5 py-3.5">
                    <p className="font-medium">{a.title}</p>
                    <p className="text-sm text-muted">
                      {formatDateTime(a.starts_at, i18n.language)} · {a.customer?.full_name ?? ''}
                    </p>
                    {a.address && <p className="text-sm text-muted">{a.address}</p>}
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Card>
      </div>
    </div>
  );
}

export function StaffTasksPage() {
  const { t, i18n } = useTranslation();
  const tasks = useQuery({ queryKey: queryKeys.tasks.mine, queryFn: () => services.projects.myTasks() });
  const setStatus = useAppMutation((v: { id: string; status: TaskStatus }) => services.projects.setTaskStatus(v.id, v.status), {
    invalidate: [queryKeys.tasks.mine],
    success: false,
  });
  return (
    <div className="animate-in">
      <PageHeader title={t('nav.myTasks')} />
      <Card>
        <QueryState query={tasks} isEmpty={(d) => d.length === 0} empty={<EmptyState />}>
          {(rows) => (
            <ul className="divide-y divide-line/70">
              {rows.map((task) => (
                <li key={task.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <p className="font-medium">{task.title}</p>
                    <p className="text-sm text-muted">
                      <Link to={`/staff/projects/${task.project?.id}`} className="hover:text-walnut">
                        {task.project?.project_number} · {task.project?.title}
                      </Link>
                      {task.due_date && ` · ${formatDate(task.due_date, i18n.language)}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {TASK_STATUSES.map((s) => (
                      <button
                        key={s}
                        onClick={() => setStatus.mutate({ id: task.id, status: s })}
                        aria-pressed={task.status === s}
                        className={cx(
                          'min-h-9 rounded-lg px-3 text-xs font-medium',
                          task.status === s ? 'bg-walnut text-cream' : 'bg-beige/60 text-muted hover:text-ink',
                        )}
                      >
                        {t(`enums.taskStatus.${s}`)}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
    </div>
  );
}

export function CustomerHome() {
  const { t, i18n } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const projects = useQuery({ queryKey: queryKeys.projects.list({ mine: true }), queryFn: () => services.projects.list({ pageSize: 50 }) });
  const quotations = useQuery({ queryKey: queryKeys.quotations.list({ mine: true }), queryFn: () => services.quotations.list({ pageSize: 20 }) });
  const enquiries = useQuery({ queryKey: queryKeys.enquiries.list({ mine: true }), queryFn: () => services.enquiries.list({ pageSize: 50 }) });
  const wa = whatsappLink(BUSINESS_WHATSAPP, `Hello Triple Dot WoodCraft, this is ${profile.full_name}.`);
  const awaiting = (quotations.data?.rows ?? []).filter((q) => q.status === 'SENT').length;

  const tiles = [
    { label: t('nav.myProjects'), value: projects.data?.count, icon: FolderOpen, to: '#my-projects' },
    { label: t('nav.myQuotations'), value: quotations.data?.count, icon: FileText, to: '#my-quotations' },
    { label: t('nav.myEnquiries'), value: enquiries.data?.count, icon: MessageSquareText, to: '/customer/enquiries' },
    { label: t('customerHome.pendingActions'), value: quotations.data ? awaiting : undefined, icon: Star, to: '#my-quotations' },
  ];

  return (
    <div className="space-y-6 animate-in">
      <section className="grid gap-4 xl:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        {/* Welcome banner */}
        <div className="wood relative overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-soft)]">
          <img src="/brand/interiors/cust-hero.webp" alt="" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover sm:block" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-[#4a2c19] via-[#4a2c19]/85 to-transparent sm:block" />
          <div className="relative p-6 sm:max-w-[62%] sm:p-9">
            <h1 className="break-words font-display text-[1.7rem] font-bold leading-tight text-cream sm:text-4xl">{t('customerHome.welcome', { name: profile.full_name.split(' ')[0] })}</h1>
            <p className="mt-2 text-cream/80">{t('customerHome.heroSub')}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to="/customer/enquiries?new=1" className="inline-flex max-w-full items-center gap-2 rounded-full bg-cream px-5 py-2.5 text-left text-sm font-semibold text-walnut shadow-sm hover:bg-white">
                <Plus className="size-4" /> {t('customerHome.startEnquiry')} <ArrowRight className="size-4" />
              </Link>
              <Link to="/designs" className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-cream ring-1 ring-cream/40 hover:bg-white/10">
                <Palette className="size-4" /> {t('nav.designs')}
              </Link>
            </div>
          </div>
        </div>
        {/* Count tiles */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 [&>*]:min-w-0">
          {tiles.map((tile) => {
            const inner = (
              <div className="card flex h-full flex-col items-center justify-center gap-2 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
                <span className="icon-badge-soft size-12">
                  <tile.icon className="size-5" />
                </span>
                <p className="line-clamp-2 text-sm text-muted">{tile.label}</p>
                <p className="text-3xl font-bold tabular-nums text-wood">{tile.value ?? '–'}</p>
              </div>
            );
            return tile.to.startsWith('#') ? (
              <a key={tile.label} href={tile.to}>
                {inner}
              </a>
            ) : (
              <Link key={tile.label} to={tile.to}>
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr_0.8fr] [&>*]:min-w-0">
        <Card id="my-projects" className="p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-wood">
            <FolderOpen className="size-5" /> {t('nav.myProjects')}
          </h2>
          <QueryState
            query={projects}
            isEmpty={(d) => d.rows.length === 0}
            empty={
              <EmptyState
                title={t('projects.customerEmpty')}
                action={<ButtonLink to="/designs" size="sm">{t('customerHome.exploreDesigns')}</ButtonLink>}
              />
            }
          >
            {(d) => (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {d.rows.map((p) => (
                  <ProjectCard key={p.id} p={{ ...p, budget: null, customer: null }} to={`/customer/projects/${p.id}`} />
                ))}
              </div>
            )}
          </QueryState>
        </Card>

        <Card id="my-quotations" className="p-5">
          <h2 className="mb-4 text-lg font-semibold text-wood">{t('customerHome.latestQuotations')}</h2>
          <QueryState
            query={quotations}
            isEmpty={(d) => d.rows.length === 0}
            empty={
              <EmptyState
                title={t('quotations.customerEmpty')}
                action={<ButtonLink to="/customer/enquiries?new=1" size="sm">{t('customerHome.requestQuotation')}</ButtonLink>}
              />
            }
          >
            {(d) => (
              <ul className="divide-y divide-line/70">
                {d.rows.slice(0, 6).map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span className="font-medium">{q.quotation_number}</span>
                    <StatusBadge status={q.status} group="quotationStatus" />
                    <span className="font-semibold tabular-nums">{formatINR(q.grand_total, { compact: true })}</span>
                    <span className="hidden text-muted sm:inline">{formatDate(q.quotation_date, i18n.language)}</span>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Card>

        <div className="card relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-gold-soft to-beige p-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-wood">{t('customerHome.needHelp')}</h2>
            <p className="mt-1 text-sm text-muted">{t('customerHome.needHelpBody')}</p>
          </div>
          <span className="icon-badge my-5 size-16 self-center">
            <Headset className="size-7" />
          </span>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-walnut px-4 py-2.5 text-sm font-semibold text-cream hover:bg-wood">
              <MessageCircle className="size-4" /> {t('customerHome.contactUs')} <ArrowRight className="size-4" />
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
