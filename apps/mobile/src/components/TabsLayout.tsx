import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme';
import type { IconName } from './ui';

export interface TabDef {
  name: string;
  label: string;
  icon: IconName;
}

/** Bottom tabs used by each role. Only declared screens appear (SDK 58). */
export function RoleTabs({ tabs }: { tabs: TabDef[] }) {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.walnut,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, minHeight: 60 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.cream },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.label),
            tabBarAccessibilityLabel: t(tab.label),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={(focused ? tab.icon.replace('-outline', '') : tab.icon) as IconName} size={23} color={color as string} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
