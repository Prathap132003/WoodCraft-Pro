import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Briefcase, MessageSquareText, Users } from 'lucide-react';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { Card, CardHeader, EmptyState, PageHeader, QueryState, StatusBadge } from '@/components/ui';

/** Searches customers, projects and enquiries the user is allowed to see (RLS applies). */
export function SearchPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const role = useAuth((s) => s.profile?.role);
  const base = role === 'OWNER' ? '/owner' : '/staff';
  const results = useQuery({
    queryKey: ['search', q],
    enabled: q.length > 0,
    queryFn: async () => {
      const [customers, projects, enquiries] = await Promise.all([
        role === 'OWNER' ? services.customers.list({ search: q, pageSize: 8 }) : Promise.resolve({ rows: [] }),
        services.projects.list({ search: q, pageSize: 8 }),
        services.enquiries.list({ search: q, pageSize: 8 }),
      ]);
      return { customers: customers.rows, projects: projects.rows, enquiries: enquiries.rows };
    },
  });

  return (
    <div className="animate-in">
      <PageHeader title={`${t('common.search')}: “${q}”`} />
      <QueryState
        query={results}
        isEmpty={(d) => d.customers.length + d.projects.length + d.enquiries.length === 0}
        empty={<Card><EmptyState title={t('brand.noResults')} /></Card>}
      >
        {(d) => (
          <div className="grid gap-6 lg:grid-cols-3">
            {d.customers.length > 0 && (
              <Card>
                <CardHeader title={<span className="flex items-center gap-2"><Users className="size-4" /> {t('nav.customers')}</span>} />
                <ul className="divide-y divide-line/70">
                  {d.customers.map((c) => (
                    <li key={c.id}>
                      <Link to={`/owner/customers/${c.id}`} className="block px-5 py-3 hover:bg-cream/60">
                        <p className="font-medium">{c.full_name}</p>
                        <p className="text-sm text-muted">{[c.customer_code, c.phone].filter(Boolean).join(' · ')}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {d.projects.length > 0 && (
              <Card>
                <CardHeader title={<span className="flex items-center gap-2"><Briefcase className="size-4" /> {t('nav.projects')}</span>} />
                <ul className="divide-y divide-line/70">
                  {d.projects.map((p) => (
                    <li key={p.id}>
                      <Link to={`${base}/projects/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-cream/60">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{p.title}</p>
                          <p className="text-sm text-muted">{p.project_number}</p>
                        </div>
                        <StatusBadge status={p.status} group="projectStatus" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {d.enquiries.length > 0 && (
              <Card>
                <CardHeader title={<span className="flex items-center gap-2"><MessageSquareText className="size-4" /> {t('nav.enquiries')}</span>} />
                <ul className="divide-y divide-line/70">
                  {d.enquiries.map((e) => (
                    <li key={e.id}>
                      <Link to={`${base}/enquiries/${e.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-cream/60">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{e.customer?.full_name}</p>
                          <p className="text-sm text-muted">{e.enquiry_number} · {t(`enums.projectType.${e.project_type}`)}</p>
                        </div>
                        <StatusBadge status={e.status} group="enquiryStatus" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )}
      </QueryState>
    </div>
  );
}
