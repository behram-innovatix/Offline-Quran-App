import { BottomTabBar, Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { raised } from '@/components/card';
import { AppLogo, HeaderActions } from '@/components/header';
import { Icon, type IconName } from '@/components/icon';
import { MiniPlayer } from '@/components/mini-player';
import { useThemeColors } from '@/components/theme';

const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  quran: 'quran',
  learn: 'learn',
  prayer: 'prayer',
  qibla: 'qibla',
  settings: 'settings',
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  // Keep the tab bar above the phone's navigation bar (Android draws edge to edge).
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      tabBar={(props) => (
        <>
          <MiniPlayer />
          <BottomTabBar {...props} />
        </>
      )}
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 22 },
        headerTitleAlign: 'left',
        headerRight: () => <HeaderActions />,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          ...raised(colors.shadow),
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.background },
        animation: 'shift',
        tabBarIcon: ({ color }) => <Icon name={TAB_ICONS[route.name] ?? 'home'} color={color} />,
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('home'),
          headerTitle: () => <AppLogo />,
          headerRight: () => <HeaderActions search />,
        }}
      />
      <Tabs.Screen
        name="quran"
        options={{
          title: t('quran'),
          headerTitle: t('surahs'),
          headerRight: () => <HeaderActions search bookmarks />,
        }}
      />
      <Tabs.Screen name="learn" options={{ title: t('learn') }} />
      <Tabs.Screen name="prayer" options={{ title: t('prayer'), headerTitle: t('prayerTimes') }} />
      <Tabs.Screen name="qibla" options={{ title: t('qibla'), headerTitle: t('qiblaDirection') }} />
      <Tabs.Screen name="settings" options={{ title: t('settings') }} />
    </Tabs>
  );
}
