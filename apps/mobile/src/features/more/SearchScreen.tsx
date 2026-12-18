import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { services } from '@/services/supabase';
import { useMe } from '@/hooks';
import { Card, Divider, EmptyState, ListItem, QueryView, Screen, StatusBadge, T } from '@/components/ui';
import { colors, radius, space } from '@/theme';

/** Searches customers (owner), projects and enquiries the user can see (RLS applies). */
export function SearchScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const me = useMe()!;
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(id);
  }, [text]);

  const results = useQuery({
    queryKey: ['search', q],
    enabled: q.length > 1,
    queryFn: async () => {
      const [customers, projects, enquiries] = await Promise.all([
        me.role === 'OWNER' ? services.customers.list({ search: q, pageSize: 8 }) : Promise.resolve({ rows: [] }),
        services.projects.list({ search: q, pageSize: 8 }),
        me.role !== 'CUSTOMER' ? services.enquiries.list({ search: q, pageSize: 8 }) : Promise.resolve({ rows: [] }),
      ]);
      return { customers: customers.rows, projects: projects.rows, enquiries: enquiries.rows };
    },
  });

  return (
    <Screen edges={['bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 }}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          autoFocus
          value={text}
          onChangeText={setText}
          placeholder={t('brand.searchAnything')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t('common.search')}
          returnKeyType="search"
          style={{ flex: 1, minHeight: 50, fontSize: 16, paddingHorizontal: 10, color: colors.ink }}
        />
      </View>
      {q.length > 1 && (
        <View style={{ marginTop: space.lg }}>
          <QueryView
            query={results}
            isEmpty={(d) => d.customers.length + d.projects.length + d.enquiries.length === 0}
            empty={<EmptyState icon="search" title={t('brand.noResults')} />}
          >
            {(d) => (
              <View style={{ gap: space.md }}>
                {d.customers.length > 0 && (
                  <Card>
                    <T variant="eyebrow">{t('nav.customers')}</T>
                    {d.customers.map((c, i) => (
                      <View key={c.id}>
                        {i > 0 && <Divider />}
                        <ListItem title={c.full_name} subtitle={[c.customer_code, c.phone].filter(Boolean).join(' · ')} onPress={() => router.push(`/customers/${c.id}`)} />
                      </View>
                    ))}
                  </Card>
                )}
                {d.projects.length > 0 && (
                  <Card>
                    <T variant="eyebrow">{t('nav.projects')}</T>
                    {d.projects.map((p, i) => (
                      <View key={p.id}>
                        {i > 0 && <Divider />}
                        <ListItem title={p.title} subtitle={p.project_number} right={<StatusBadge status={p.status} group="projectStatus" />} onPress={() => router.push(`/projects/${p.id}`)} />
                      </View>
                    ))}
                  </Card>
                )}
                {d.enquiries.length > 0 && (
                  <Card>
                    <T variant="eyebrow">{t('nav.enquiries')}</T>
                    {d.enquiries.map((e, i) => (
                      <View key={e.id}>
                        {i > 0 && <Divider />}
                        <ListItem
                          title={e.customer?.full_name ?? ''}
                          subtitle={`${e.enquiry_number} · ${t(`enums.projectType.${e.project_type}`)}`}
                          right={<StatusBadge status={e.status} group="enquiryStatus" />}
                          onPress={() => router.push(`/enquiries/${e.id}`)}
                        />
                      </View>
                    ))}
                  </Card>
                )}
              </View>
            )}
          </QueryView>
        </View>
      )}
    </Screen>
  );
}
