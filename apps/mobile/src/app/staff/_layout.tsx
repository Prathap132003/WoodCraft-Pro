import { RoleTabs } from '@/components/TabsLayout';

export default function StaffTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', label: 'nav.myProjects', icon: 'briefcase-outline' },
        { name: 'tasks', label: 'nav.myTasks', icon: 'checkbox-outline' },
        { name: 'visits', label: 'nav.siteVisits', icon: 'calendar-outline' },
        { name: 'requests', label: 'nav.materialRequests', icon: 'cube-outline' },
        { name: 'more', label: 'mobile.more', icon: 'menu-outline' },
      ]}
    />
  );
}
