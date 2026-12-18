import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@woodcraft/shared-utils';
import { Card, Progress, Row, StatusBadge, T } from '@/components/ui';
import { space } from '@/theme';

export interface ProjectCardData {
  id: string;
  project_number: string;
  title: string;
  status: string;
  progress_percent: number;
  site_address: string | null;
  expected_completion_date: string | null;
  customer?: { full_name: string } | null;
}

export function ProjectCard({ project: p, onPress }: { project: ProjectCardData; onPress: () => void }) {
  const { t, i18n } = useTranslation();
  return (
    <Card onPress={onPress} accessibilityLabel={`${p.title}, ${t(`enums.projectStatus.${p.status}`)}, ${p.progress_percent}%`}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="caption">{p.project_number}</T>
          <T variant="subheading" numberOfLines={2}>
            {p.title}
          </T>
          {p.customer ? <T variant="caption">{p.customer.full_name}</T> : null}
        </View>
        <StatusBadge status={p.status} group="projectStatus" />
      </Row>
      <View style={{ marginTop: space.md }}>
        <Progress value={p.progress_percent} />
      </View>
      {(p.site_address || p.expected_completion_date) && (
        <T variant="caption" numberOfLines={1} style={{ marginTop: space.sm }}>
          {[p.expected_completion_date ? formatDate(p.expected_completion_date, i18n.language) : null, p.site_address].filter(Boolean).join(' · ')}
        </T>
      )}
    </Card>
  );
}
