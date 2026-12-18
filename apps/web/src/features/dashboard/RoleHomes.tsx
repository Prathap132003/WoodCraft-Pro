import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CalendarClock, MessageCircle, Palette, Plus } from 'lucide-react';
import { queryKeys } from '@woodcraft/shared-services';
import type { TaskStatus } from '@woodcraft/shared-types';
import { TASK_STATUSES } from '@woodcraft/shared-constants';
import { formatDate, formatDateTime, whatsappLink } from '@woodcraft/shared-utils';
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
  const { t } = useTranslation();
  const profile = useAuth((s) => s.profile)!;
  const projects = useQuery({ queryKey: queryKeys.projects.list({ mine: true }), queryFn: () => services.projects.list({ pageSize: 50 }) });
  const quotations = useQuery({ queryKey: queryKeys.quotations.list({ mine: true }), queryFn: () => services.quotations.list({ pageSize: 10 }) });
  const wa = whatsappLink(BUSINESS_WHATSAPP, `Hello WoodCraft Pro, this is ${profile.full_name}.`);

  return (
    <div className="space-y-8 animate-in">
      <div className="wood-grain relative overflow-hidden rounded-[var(--radius-card)] p-7 text-cream sm:p-10">
        <h1 className="font-display text-4xl font-semibold">{t('customerHome.title', { name: profile.full_name.split(' ')[0] })}</h1>
        <p className="mt-2 max-w-xl text-cream/75">{t('customerHome.subtitle')}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <ButtonLink to="/customer/enquiries?new=1" variant="secondary" icon={<Plus className="size-4" />}>
            {t('customerHome.startEnquiry')}
          </ButtonLink>
          <Link to="/designs" className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium text-cream ring-1 ring-white/25 hover:bg-white/10">
            <Palette className="size-4" /> {t('nav.designs')}
          </Link>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1f7a4d] px-4 text-sm font-medium text-white">
              <MessageCircle className="size-4" /> {t('customerHome.contactUs')}
            </a>
          )}
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t('nav.myProjects')}</h2>
        <QueryState query={projects} isEmpty={(d) => d.rows.length === 0} empty={<Card><EmptyState title={t('projects.customerEmpty')} /></Card>}>
          {(data) => (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.rows.map((p) => (
                <ProjectCard key={p.id} p={{ ...p, budget: null, customer: null }} to={`/customer/projects/${p.id}`} />
              ))}
            </div>
          )}
        </QueryState>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t('nav.myQuotations')}</h2>
        <Card>
          <QueryState query={quotations} isEmpty={(d) => d.rows.length === 0} empty={<EmptyState title={t('quotations.customerEmpty')} />}>
            {(data) => (
              <ul className="divide-y divide-line/70">
                {data.rows.map((q) => (
                  <li key={q.id} className="flex items-center justify-between px-5 py-3.5">
                    <div>
                      <p className="font-medium">
                        {q.quotation_number} <span className="text-muted">v{q.version}</span>
                      </p>
                      <p className="text-sm text-muted">{q.project?.title}</p>
                    </div>
                    <StatusBadge status={q.status} group="quotationStatus" />
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Card>
      </section>
    </div>
  );
}
