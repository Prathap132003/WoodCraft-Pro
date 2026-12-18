import { RoleTabs } from '@/components/TabsLayout';

export default function OwnerTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', label: 'nav.dashboard', icon: 'grid-outline' },
        { name: 'customers', label: 'nav.customers', icon: 'people-outline' },
        { name: 'enquiries', label: 'nav.enquiries', icon: 'chatbubbles-outline' },
        { name: 'projects', label: 'nav.projects', icon: 'briefcase-outline' },
        { name: 'more', label: 'mobile.more', icon: 'menu-outline' },
      ]}
    />
  );
}
