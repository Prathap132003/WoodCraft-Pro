import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow } from '@/theme';
import type { IconName } from './ui';

export interface TabDef {
  name: string;
  label: string;
  icon: IconName;
}

/**
 * Bottom tabs for each role. The active tab is a filled walnut pill with a
 * white icon and label, as in the mobile mockups. Only declared screens appear.
 */
export function RoleTabs({ tabs }: { tabs: TabDef[] }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.white,
        tabBarInactiveTintColor: colors.walnut,
        tabBarActiveBackgroundColor: colors.walnut,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          height: 74 + insets.bottom,
          paddingBottom: insets.bottom + 8,
          paddingTop: 8,
          paddingHorizontal: 6,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          ...shadow,
        },
        tabBarItemStyle: { borderRadius: 20, marginHorizontal: 3, overflow: 'hidden' },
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
