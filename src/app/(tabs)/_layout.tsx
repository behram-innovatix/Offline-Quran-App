import { BottomTabBar, Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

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
  return (
    <Tabs
      tabBar={(props) => (
        <>
          <MiniPlayer />
          <BottomTabBar {...props} />
        </>
      )}
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.background },
        tabBarIcon: ({ color }) => <Icon name={TAB_ICONS[route.name] ?? 'home'} color={color} />,
      })}
    >
      <Tabs.Screen name="index" options={{ title: t('home'), headerTitle: t('appName') }} />
      <Tabs.Screen name="quran" options={{ title: t('quran'), headerTitle: t('surahs') }} />
      <Tabs.Screen name="learn" options={{ title: t('learn') }} />
      <Tabs.Screen name="prayer" options={{ title: t('prayer'), headerTitle: t('prayerTimes') }} />
      <Tabs.Screen name="qibla" options={{ title: t('qibla'), headerTitle: t('qiblaDirection') }} />
      <Tabs.Screen name="settings" options={{ title: t('settings') }} />
    </Tabs>
  );
}
