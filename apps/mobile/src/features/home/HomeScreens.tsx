import { Linking, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { queryKeys } from '@woodcraft/shared-services';
import { formatDateTime, formatINR, timeAgo, whatsappLink } from '@woodcraft/shared-utils';
import { BUSINESS_WHATSAPP, services } from '@/services/supabase';
import { useMe } from '@/hooks';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  Header,
  IconButton,
  ListItem,
  QueryView,
  Row,
  Screen,
  Section,
  Skeleton,
  StatusBadge,
  T,
  type IconName,
} from '@/components/ui';
import { ProjectCard } from '@/features/projects/ProjectCard';
import { colors, radius, space } from '@/theme';

export function NotificationBell() {
  const router = useRouter();
  const { t } = useTranslation();
  const unread = useQuery({ queryKey: queryKeys.notifications.unread, queryFn: () => services.notifications.unreadCount(), refetchInterval: 120_000 });
  return <IconButton icon="notifications-outline" label={t('nav.notifications')} badge={unread.data ?? 0} onPress={() => router.push('/notifications')} />;
}

function Stat({ label, value, icon, tone = colors.walnut, onPress }: { label: string; value: string | number; icon: IconName; tone?: string; onPress?: () => void }) {
  return (
    <Card style={styles.stat} onPress={onPress} accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.statIcon, { backgroundColor: `${tone}1A` }]}>
        <Ionicons name={icon} size={18} color={tone} />
      </View>
      <T variant="caption" numberOfLines={2}>
        {label}
      </T>
      <T variant="heading" numberOfLines={1}>
        {value}
      </T>
    </Card>
  );
}

export function OwnerDashboard() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const stats = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => services.dashboard.ownerStats() });
  const enquiries = useQuery({ queryKey: queryKeys.enquiries.recent, queryFn: () => services.enquiries.recent(5) });
  const updates = useQuery({ queryKey: queryKeys.projects.latestUpdates, queryFn: () => services.projects.latestUpdates(5) });
  const refresh = () => Promise.all([stats.refetch(), enquiries.refetch(), updates.refetch()]);
  const s = stats.data;

  return (
    <Screen onRefresh={() => void refresh()} refreshing={stats.isRefetching}>
      <Header title={t('dashboard.greeting', { name: me.full_name.split(' ')[0] })} subtitle={t('dashboard.overview')} right={<NotificationBell />} />

      <Row style={{ flexWrap: 'wrap' }}>
        <Button small title={t('dashboard.addCustomer')} icon="person-add-outline" onPress={() => router.push('/customers/new')} />
        <Button small variant="secondary" title={t('dashboard.createProject')} icon="add" onPress={() => router.push('/projects/new')} />
        <Button small variant="secondary" title={t('enquiries.new')} icon="chatbubble-ellipses-outline" onPress={() => router.push('/enquiries/new')} />
      </Row>

      <View style={styles.grid}>
        {stats.isError ? (
          <Card style={{ width: '100%' }}>
            <T>{t('common.errorBody')}</T>
            <Button small variant="secondary" title={t('common.retry')} onPress={() => void stats.refetch()} style={{ marginTop: space.sm }} />
          </Card>
        ) : !s ? (
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={96} width="48%" style={{ borderRadius: radius.lg }} />)
        ) : (
          <>
            <Stat label={t('dashboard.monthlyRevenue')} value={formatINR(s.monthly_revenue, { compact: true })} icon="trending-up" tone={colors.forest} />
            <Stat label={t('dashboard.monthlyExpenses')} value={formatINR(s.monthly_expenses, { compact: true })} icon="wallet-outline" />
            <Stat label={t('dashboard.outstanding')} value={formatINR(s.outstanding_payments, { compact: true })} icon="receipt-outline" tone={colors.gold} />
            <Stat label={t('dashboard.paymentsReceived')} value={formatINR(s.payments_received, { compact: true })} icon="checkmark-done" tone={colors.forest} />
            <Stat label={t('dashboard.activeProjects')} value={s.active_projects} icon="briefcase-outline" onPress={() => router.push('/owner/projects')} />
            <Stat label={t('dashboard.pendingEnquiries')} value={s.pending_enquiries} icon="chatbubbles-outline" tone={colors.gold} onPress={() => router.push('/owner/enquiries')} />
            <Stat label={t('dashboard.pendingQuotations')} value={`${s.pending_quotations} · ${formatINR(s.quotation_value, { compact: true })}`} icon="document-text-outline" />
            <Stat label={t('dashboard.totalCustomers')} value={s.total_customers} icon="people-outline" onPress={() => router.push('/owner/customers')} />
            <Stat label={t('dashboard.upcomingAppointments')} value={s.upcoming_appointments} icon="calendar-outline" />
            <Stat label={t('dashboard.lowStock')} value={s.low_stock_items} icon="alert-circle-outline" tone={s.low_stock_items ? colors.danger : colors.walnut} />
          </>
        )}
      </View>

      <Section title={t('dashboard.recentEnquiries')}>
        <Card>
          <QueryView query={enquiries} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('enquiries.empty')} />}>
            {(rows) =>
              rows.map((e, i) => (
                <View key={e.id}>
                  {i > 0 && <Divider />}
                  <ListItem
                    title={e.customer?.full_name ?? '—'}
                    subtitle={`${t(`enums.projectType.${e.project_type}`)} · ${timeAgo(e.created_at, i18n.language)}`}
                    right={<StatusBadge status={e.status} group="enquiryStatus" />}
                    onPress={() => router.push(`/enquiries/${e.id}`)}
                  />
                </View>
              ))
            }
          </QueryView>
        </Card>
      </Section>

      <Section title={t('dashboard.latestUpdates')}>
        <Card>
          <QueryView query={updates} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('projects.noUpdates')} />}>
            {(rows) =>
              rows.map((u, i) => (
                <View key={u.id}>
                  {i > 0 && <Divider />}
                  <ListItem
                    title={u.project?.title ?? ''}
                    subtitle={`${u.message}\n${u.author?.full_name ?? ''} · ${timeAgo(u.created_at, i18n.language)}`}
                    onPress={() => router.push(`/projects/${u.project_id}`)}
                  />
                </View>
              ))
            }
          </QueryView>
        </Card>
      </Section>
    </Screen>
  );
}

export function StaffHome() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const assignments = useQuery({ queryKey: [...queryKeys.projects.all, 'mine'], queryFn: () => services.staff.myAssignments() });
  const visits = useQuery({ queryKey: [...queryKeys.appointments.all, 'upcoming'], queryFn: () => services.appointments.upcoming(3) });

  return (
    <Screen onRefresh={() => void Promise.all([assignments.refetch(), visits.refetch()])} refreshing={assignments.isRefetching}>
      <Header title={t('dashboard.greeting', { name: me.full_name.split(' ')[0] })} subtitle={t('staffHome.title')} right={<NotificationBell />} />
      <QueryView query={visits} isEmpty={(d) => d.length === 0} empty={null} skeleton={null}>
        {(rows) => (
          <Card style={{ backgroundColor: colors.goldSoft, marginBottom: space.lg }}>
            <T variant="eyebrow">{t('nav.siteVisits')}</T>
            {rows.map((a) => (
              <T key={a.id} style={{ marginTop: 6 }}>
                {formatDateTime(a.starts_at, i18n.language)} · {a.title}
              </T>
            ))}
          </Card>
        )}
      </QueryView>
      <T variant="eyebrow" style={{ marginBottom: space.sm }}>
        {t('staffHome.assignedProjects')}
      </T>
      <QueryView query={assignments} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('projects.staffEmpty')} icon="briefcase-outline" />}>
        {(rows) => (
          <View style={{ gap: space.md }}>
            {rows.map((a) =>
              a.project ? (
                <ProjectCard
                  key={a.id}
                  project={{ ...a.project, expected_completion_date: null, customer: a.project.customer }}
                  onPress={() => router.push(`/projects/${a.project!.id}`)}
                />
              ) : null,
            )}
          </View>
        )}
      </QueryView>
    </Screen>
  );
}

export function CustomerHome() {
  const { t } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const projects = useQuery({ queryKey: queryKeys.projects.list({ mine: true }), queryFn: () => services.projects.list({ pageSize: 50 }) });
  const quotations = useQuery({ queryKey: queryKeys.quotations.list({ mine: true }), queryFn: () => services.quotations.list({ pageSize: 10 }) });
  const wa = whatsappLink(BUSINESS_WHATSAPP, `Hello WoodCraft Pro, this is ${me.full_name}.`);

  return (
    <Screen onRefresh={() => void Promise.all([projects.refetch(), quotations.refetch()])} refreshing={projects.isRefetching}>
      <Row style={{ justifyContent: 'flex-end' }}>
        <NotificationBell />
      </Row>
      <View style={styles.hero}>
        <T variant="title" color={colors.cream}>
          {t('customerHome.title', { name: me.full_name.split(' ')[0] })}
        </T>
        <T color="rgba(245,240,232,0.75)" style={{ marginTop: 6 }}>
          {t('customerHome.subtitle')}
        </T>
        <View style={{ gap: space.sm, marginTop: space.lg }}>
          <Button title={t('customerHome.startEnquiry')} variant="secondary" icon="add" onPress={() => router.push('/enquiries/new')} />
          {wa && <Button title={t('customerHome.contactUs')} variant="whatsapp" icon="logo-whatsapp" onPress={() => void Linking.openURL(wa)} />}
        </View>
      </View>

      <Section title={t('nav.myProjects')}>
        <QueryView query={projects} isEmpty={(d) => d.rows.length === 0} empty={<EmptyState title={t('projects.customerEmpty')} icon="home-outline" />}>
          {(d) => (
            <View style={{ gap: space.md }}>
              {d.rows.map((p) => (
                <ProjectCard key={p.id} project={{ ...p, customer: null }} onPress={() => router.push(`/projects/${p.id}`)} />
              ))}
            </View>
          )}
        </QueryView>
      </Section>

      <Section title={t('nav.myQuotations')}>
        <Card>
          <QueryView query={quotations} isEmpty={(d) => d.rows.length === 0} empty={<EmptyState title={t('quotations.customerEmpty')} />}>
            {(d) =>
              d.rows.map((q, i) => (
                <View key={q.id}>
                  {i > 0 && <Divider />}
                  <ListItem
                    title={`${q.quotation_number} v${q.version}`}
                    subtitle={`${q.project?.title ?? ''} · ${formatINR(q.grand_total)}`}
                    right={<StatusBadge status={q.status} group="quotationStatus" />}
                  />
                </View>
              ))
            }
          </QueryView>
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md, marginTop: space.lg },
  stat: { width: '48%', padding: space.md, gap: 4 },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  hero: { backgroundColor: colors.wood, borderRadius: radius.lg, padding: space.xl },
});
