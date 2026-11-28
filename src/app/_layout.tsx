import '@/i18n';

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useDownloads } from '@/audio/downloads';
import { useThemeColors } from '@/components/theme';
import { CONTENT_DB_ASSET, CONTENT_DB_NAME } from '@/db/content-db';
import { useUserData } from '@/db/user-db';
import { useInterfaceLanguage } from '@/i18n/use-interface-language';
import { configureNotificationHandler } from '@/prayer/adhan-notifications';
import { useAdhanScheduler } from '@/prayer/use-adhan-scheduler';

configureNotificationHandler();

export default function RootLayout() {
  const { rtl } = useInterfaceLanguage();
  const { t } = useTranslation();
  const colors = useThemeColors();
  const loadUserData = useUserData((s) => s.load);
  const refreshDownloads = useDownloads((s) => s.refresh);
  useAdhanScheduler();

  useEffect(() => {
    void loadUserData().catch(() => undefined);
    refreshDownloads();
  }, [loadUserData, refreshDownloads]);

  return (
    <View style={{ flex: 1, direction: rtl ? 'rtl' : 'ltr', backgroundColor: colors.background }}>
      <StatusBar style="auto" />
      {/* Copies the bundled, checksum-named database from the app's assets on first launch. */}
      <SQLiteProvider databaseName={CONTENT_DB_NAME} assetSource={{ assetId: CONTENT_DB_ASSET }}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.card },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="surah/[number]" options={{ title: '' }} />
          <Stack.Screen name="search" options={{ title: t('search') }} />
          <Stack.Screen name="bookmarks" options={{ title: t('bookmarksAndNotes') }} />
          <Stack.Screen name="location" options={{ title: t('chooseCity') }} />
          <Stack.Screen name="recitations" options={{ title: t('recitations') }} />
          <Stack.Screen name="credits" options={{ title: t('credits') }} />
          <Stack.Screen name="learn/facts" options={{ title: t('quranAtAGlance') }} />
          <Stack.Screen name="learn/history" options={{ title: t('historyOfQuran') }} />
          <Stack.Screen name="learn/quiz" options={{ title: t('quizTitle') }} />
        </Stack>
      </SQLiteProvider>
    </View>
  );
}
