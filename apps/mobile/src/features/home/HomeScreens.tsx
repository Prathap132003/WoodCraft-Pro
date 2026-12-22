import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { queryKeys } from '@woodcraft/shared-services';
import { formatDateTime, formatINR, whatsappLink } from '@woodcraft/shared-utils';
import { BUSINESS_WHATSAPP, services } from '@/services/supabase';
import { useMe } from '@/hooks';
import { Avatar, Card, Divider, EmptyState, ListItem, QueryView, Screen, Skeleton, StatusBadge, T, type IconName } from '@/components/ui';
import { BrandHeader, IconBadge, INTERIORS, LOGO_FULL, NotificationBell, PillButton, SectionTitle, WoodCard, brandStyles } from '@/components/brand';
import { ProjectCard } from '@/features/projects/ProjectCard';
import { colors, radius, serif, shadow, space } from '@/theme';

export { NotificationBell } from '@/components/brand';

/** Empty state card with a soft icon and a call to action, as in the mockups. */
function EmptyCard({ icon, text, action, onAction }: { icon: IconName; text: string; action: string; onAction: () => void }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.md }}>
      <IconBadge icon={icon} size={64} />
      <T style={{ textAlign: 'center', fontSize: 16 }}>{text}</T>
      <PillButton title={action} variant="dark" trailing onPress={onAction} />
    </Card>
  );
}

// ---------------------------------------------------------------------
// Owner
// ---------------------------------------------------------------------
function ActionTile({ icon, title, hint, onPress }: { icon: IconName; title: string; hint: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
      <IconBadge icon={icon} size={50} />
      <View style={{ flex: 1, minWidth: 0, paddingBottom: 14 }}>
        <Text style={styles.tileTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.tileHint} numberOfLines={2}>
          {hint}
        </Text>
      </View>
      <View style={styles.tileArrow}>
        <Ionicons name="arrow-forward" size={14} color={colors.cream} />
      </View>
    </Pressable>
  );
}

export function OwnerDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const stats = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => services.dashboard.ownerStats() });
  const s = stats.data;

  return (
    <Screen onRefresh={() => void stats.refetch()} refreshing={stats.isRefetching} contentStyle={{ paddingTop: 0 }}>
      {/* Logo + interior header */}
      <View style={styles.ownerTop}>
        <Image source={INTERIORS.ownerHero} style={styles.ownerTopImg} resizeMode="cover" />
        <View style={styles.ownerTopBar}>
          <Pressable onPress={() => router.push('/owner/more')} accessibilityRole="button" accessibilityLabel={t('mobile.more')} style={styles.roundBtn}>
            <Ionicons name="menu" size={24} color={colors.walnut} />
          </Pressable>
          <View style={styles.roundBtn}>
            <NotificationBell />
          </View>
        </View>
        <Image source={LOGO_FULL} style={styles.ownerLogo} resizeMode="contain" accessibilityLabel="Triple Dot WoodCraft" />
      </View>

      {/* Greeting */}
      <Card style={styles.greet}>
        <Avatar name={me.full_name} size={54} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.greetName} numberOfLines={1}>
            {me.full_name.split(' ')[0]} 👋
          </Text>
          <T variant="caption" numberOfLines={2}>
            {t('brand.letsBuild')}
          </T>
        </View>
        <PillButton title={t('brand.viewProfile')} variant="dark" trailing onPress={() => router.push('/settings')} />
      </Card>

      {/* Business overview */}
      <WoodCard style={{ marginTop: space.md, padding: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Ionicons name="stats-chart" size={20} color={colors.cream} />
            <Text style={{ color: colors.cream, fontSize: 18, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>
              {t('brand.businessOverview')}
            </Text>
          </View>
          <View style={styles.chip}>
            <Text style={{ color: colors.cream, fontSize: 13 }}>{t('brand.thisMonth')}</Text>
          </View>
        </View>
        {stats.isError ? (
          <Text style={{ color: colors.cream, marginTop: space.md }}>{t('common.errorBody')}</Text>
        ) : (
          <View style={styles.metrics}>
            {[
              { icon: 'wallet-outline' as IconName, label: t('dashboard.revenue'), value: s ? formatINR(s.monthly_revenue, { compact: true }) : null },
              { icon: 'receipt-outline' as IconName, label: t('dashboard.expenses'), value: s ? formatINR(s.monthly_expenses, { compact: true }) : null },
              { icon: 'card-outline' as IconName, label: t('brand.payments'), value: s ? formatINR(s.payments_received, { compact: true }) : null },
              { icon: 'folder-open-outline' as IconName, label: t('nav.projects'), value: s ? String(s.active_projects) : null },
            ].map((m, i) => (
              <View key={m.label} style={[styles.metric, i > 0 && styles.metricDivider]}>
                <Ionicons name={m.icon} size={22} color="#E7C49A" />
                {m.value == null ? <Skeleton height={18} width={40} style={{ marginTop: 6, opacity: 0.4 }} /> : <Text style={styles.metricValue}>{m.value}</Text>}
                <Text style={styles.metricLabel} numberOfLines={1}>
                  {m.label}
                </Text>
              </View>
            ))}
          </View>
        )}
      </WoodCard>

      {/* Action tiles */}
      <View style={styles.tiles}>
        <ActionTile icon="person-add-outline" title={t('dashboard.addCustomer')} hint={t('brand.addCustomerHint')} onPress={() => router.push('/customers/new')} />
        <ActionTile icon="add-circle-outline" title={t('dashboard.createProject')} hint={t('brand.createProjectHint')} onPress={() => router.push('/projects/new')} />
        <ActionTile icon="search" title={t('common.search')} hint={t('brand.searchHint')} onPress={() => router.push('/search')} />
        <ActionTile
          icon="clipboard-outline"
          title={t('nav.enquiries')}
          hint={s ? `${s.pending_enquiries} · ${t('brand.enquiriesHint')}` : t('brand.enquiriesHint')}
          onPress={() => router.push('/owner/enquiries')}
        />
        <ActionTile icon="color-palette-outline" title={t('nav.designs')} hint={t('brand.designsHint')} onPress={() => router.push('/designs')} />
        <ActionTile icon="people-outline" title={t('nav.customers')} hint={t('brand.customersHint')} onPress={() => router.push('/owner/customers')} />
      </View>

      {/* Promo */}
      <WoodCard style={{ marginTop: space.md }}>
        <View style={{ flexDirection: 'row', minHeight: 150 }}>
          <View style={{ flex: 1.15, padding: space.lg, justifyContent: 'center' }}>
            <Text style={[brandStyles.heroTitle, { fontSize: 22, lineHeight: 28 }]}>{t('brand.promoTitle')}</Text>
            <Text style={brandStyles.heroBody}>{t('brand.promoBody')}</Text>
            <View style={{ marginTop: space.md, alignSelf: 'flex-start' }}>
              <PillButton title={t('customerHome.exploreDesigns')} trailing onPress={() => router.push('/designs')} />
            </View>
          </View>
          <Image source={INTERIORS.promo} style={styles.promoImg} resizeMode="cover" />
        </View>
      </WoodCard>
    </Screen>
  );
}

// ---------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------
export function StaffHome() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const assignments = useQuery({ queryKey: [...queryKeys.projects.all, 'mine'], queryFn: () => services.staff.myAssignments() });
  const visits = useQuery({ queryKey: [...queryKeys.appointments.all, 'upcoming'], queryFn: () => services.appointments.upcoming(3) });

  return (
    <Screen onRefresh={() => void Promise.all([assignments.refetch(), visits.refetch()])} refreshing={assignments.isRefetching}>
      <BrandHeader />
      <WoodCard style={{ padding: space.xl }}>
        <Text style={brandStyles.heroTitle}>{t('dashboard.greeting', { name: me.full_name.split(' ')[0] })}</Text>
        <Text style={brandStyles.heroBody}>{t('staffHome.title')}</Text>
        <QueryView query={visits} isEmpty={(d) => d.length === 0} empty={null} skeleton={null}>
          {(rows) => (
            <View style={{ marginTop: space.md, gap: 4 }}>
              {rows.map((a) => (
                <Text key={a.id} style={{ color: '#E7C49A', fontSize: 14 }}>
                  {formatDateTime(a.starts_at, i18n.language)} · {a.title}
                </Text>
              ))}
            </View>
          )}
        </QueryView>
      </WoodCard>
      <SectionTitle title={t('staffHome.assignedProjects')} />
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

// ---------------------------------------------------------------------
// Customer
// ---------------------------------------------------------------------
export function CustomerHome() {
  const { t } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const projects = useQuery({ queryKey: queryKeys.projects.list({ mine: true }), queryFn: () => services.projects.list({ pageSize: 50 }) });
  const quotations = useQuery({ queryKey: queryKeys.quotations.list({ mine: true }), queryFn: () => services.quotations.list({ pageSize: 10 }) });
  const wa = whatsappLink(BUSINESS_WHATSAPP, `Hello Triple Dot WoodCraft, this is ${me.full_name}.`);
  const welcome = t('customerHome.welcome', { name: '' }).replace(/[,!\s]+$/, ',');

  return (
    <Screen onRefresh={() => void Promise.all([projects.refetch(), quotations.refetch()])} refreshing={projects.isRefetching}>
      <BrandHeader />

      {/* Welcome: photo banner on top, text and actions below (fits narrow phones and long Tamil text) */}
      <WoodCard>
        <View style={styles.custHeroImgWrap}>
          <Image source={INTERIORS.living} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={styles.custHeroShade} />
        </View>
        <View style={{ padding: space.xl, paddingTop: space.lg, gap: space.sm }}>
          <Text style={brandStyles.heroTitle} numberOfLines={2}>
            {welcome} <Text style={{ color: '#E7C49A' }}>{me.full_name.split(' ')[0]}</Text>
          </Text>
          <Text style={[brandStyles.heroBody, { marginTop: 0 }]}>{t('customerHome.subtitle')}</Text>
          <View style={{ marginTop: space.sm, gap: space.sm }}>
            <PillButton title={t('customerHome.startEnquiry')} icon="add" trailing onPress={() => router.push('/enquiries/new')} />
            <PillButton title={t('nav.designs')} icon="color-palette-outline" variant="outline" onPress={() => router.push('/customer/designs')} />
            {wa ? <PillButton title={t('customerHome.contactUs')} icon="logo-whatsapp" variant="whatsapp" onPress={() => void Linking.openURL(wa)} /> : null}
          </View>
        </View>
      </WoodCard>

      <SectionTitle title={t('nav.myProjects')} />
      <QueryView
        query={projects}
        isEmpty={(d) => d.rows.length === 0}
        empty={<EmptyCard icon="home-outline" text={t('projects.customerEmpty')} action={t('customerHome.exploreDesigns')} onAction={() => router.push('/customer/designs')} />}
      >
        {(d) => (
          <View style={{ gap: space.md }}>
            {d.rows.map((p) => (
              <ProjectCard key={p.id} project={{ ...p, customer: null }} onPress={() => router.push(`/projects/${p.id}`)} />
            ))}
          </View>
        )}
      </QueryView>

      <SectionTitle title={t('nav.myQuotations')} />
      <QueryView
        query={quotations}
        isEmpty={(d) => d.rows.length === 0}
        empty={<EmptyCard icon="document-text-outline" text={t('quotations.customerEmpty')} action={t('customerHome.requestQuotation')} onAction={() => router.push('/enquiries/new')} />}
      >
        {(d) => (
          <Card>
            {d.rows.map((q, i) => (
              <View key={q.id}>
                {i > 0 && <Divider />}
                <ListItem
                  title={`${q.quotation_number} v${q.version}`}
                  subtitle={`${q.project?.title ?? ''} · ${formatINR(q.grand_total)}`}
                  right={<StatusBadge status={q.status} group="quotationStatus" />}
                />
              </View>
            ))}
          </Card>
        )}
      </QueryView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ownerTop: { marginHorizontal: -space.lg, height: 240, marginBottom: -28 },
  ownerTopImg: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '56%', borderBottomLeftRadius: 140 },
  ownerTopBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.md, paddingTop: space.sm },
  roundBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(251,244,236,0.92)', alignItems: 'center', justifyContent: 'center' },
  ownerLogo: { position: 'absolute', left: space.sm, top: 60, width: 210, height: 125 },
  greet: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.xl },
  greetName: { fontSize: 22, fontWeight: '700', color: colors.wood, fontFamily: serif },
  chip: { borderWidth: 1, borderColor: 'rgba(251,244,236,0.5)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  metrics: { flexDirection: 'row', marginTop: space.lg },
  metric: { flex: 1, alignItems: 'center', gap: 3, paddingHorizontal: 2 },
  metricDivider: { borderLeftWidth: 1, borderLeftColor: 'rgba(251,244,236,0.25)' },
  metricValue: { color: colors.cream, fontSize: 17, fontWeight: '700', marginTop: 2 },
  metricLabel: { color: 'rgba(251,244,236,0.8)', fontSize: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md, marginTop: space.md },
  tile: {
    width: '48.4%',
    minHeight: 100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.md,
    paddingRight: space.sm,
    ...shadow,
  },
  tileTitle: { fontSize: 15, fontWeight: '700', color: colors.wood },
  tileHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
  tileArrow: { position: 'absolute', right: 8, bottom: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.walnut, alignItems: 'center', justifyContent: 'center' },
  promoImg: { flex: 1, borderTopLeftRadius: 80 },
  custHeroImgWrap: { height: 150, overflow: 'hidden', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  custHeroShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(59,36,22,0.15)' },
});
