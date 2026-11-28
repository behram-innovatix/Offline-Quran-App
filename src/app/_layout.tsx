import '@/i18n';

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useThemeColors } from '@/components/theme';
import { CONTENT_DB_ASSET, CONTENT_DB_NAME } from '@/db/content-db';
import { useInterfaceLanguage } from '@/i18n/use-interface-language';

export default function RootLayout() {
  const { rtl } = useInterfaceLanguage();
  const { t } = useTranslation();
  const colors = useThemeColors();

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
          <Stack.Screen name="index" options={{ title: t('appName') }} />
          <Stack.Screen name="surah/[number]" options={{ title: '' }} />
          <Stack.Screen name="settings" options={{ title: t('settings') }} />
          <Stack.Screen name="credits" options={{ title: t('credits') }} />
        </Stack>
      </SQLiteProvider>
    </View>
  );
}
