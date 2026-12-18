import { RoleTabs } from '@/components/TabsLayout';

export default function CustomerTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', label: 'nav.home', icon: 'home-outline' },
        { name: 'designs', label: 'nav.designs', icon: 'color-palette-outline' },
        { name: 'enquiries', label: 'nav.myEnquiries', icon: 'document-text-outline' },
        { name: 'more', label: 'mobile.more', icon: 'menu-outline' },
      ]}
    />
  );
}
