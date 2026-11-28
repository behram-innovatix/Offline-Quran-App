import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import { useSettings, type ThemeMode } from '@/store/settings-store';

import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { useThemeColors } from './theme';

/** The app icon, used in place of the app name in the header. */
export function AppLogo() {
  const { t } = useTranslation();
  return (
    <Image
      source={require('../../assets/images/icon.png')}
      accessibilityLabel={t('appName')}
      style={styles.logo}
    />
  );
}

const NEXT_MODE: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const MODE_ICON: Record<ThemeMode, IconName> = { system: 'autoTheme', light: 'sun', dark: 'moon' };

/** Cycles the appearance: Auto (follow phone) → Light → Dark. */
export function ThemeToggle() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const mode = useSettings((s) => s.themeMode);
  const setThemeMode = useSettings((s) => s.setThemeMode);
  const labels: Record<ThemeMode, string> = {
    system: t('themeSystem'),
    light: t('themeLight'),
    dark: t('themeDark'),
  };
  return (
    <HeaderButton
      icon={MODE_ICON[mode]}
      label={`${t('appearance')}: ${labels[mode]}`}
      onPress={() => setThemeMode(NEXT_MODE[mode])}
      color={colors.text}
    />
  );
}

function HeaderButton({
  icon,
  label,
  onPress,
  color,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color: string;
}) {
  const colors = useThemeColors();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      scaleTo={0.88}
      style={[styles.button, { backgroundColor: colors.chip }]}
    >
      <Icon name={icon} color={color} size={20} />
    </PressableScale>
  );
}

/** Right side of a tab header: optional search and bookmarks, then the theme toggle. */
export function HeaderActions({
  search = false,
  bookmarks = false,
}: {
  search?: boolean;
  bookmarks?: boolean;
}) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  return (
    <View style={styles.actions}>
      {bookmarks ? (
        <HeaderButton
          icon="bookmark"
          label={t('bookmarks')}
          onPress={() => router.push('/bookmarks')}
          color={colors.accent}
        />
      ) : null}
      {search ? (
        <HeaderButton
          icon="search"
          label={t('search')}
          onPress={() => router.push('/search')}
          color={colors.accent}
        />
      ) : null}
      <ThemeToggle />
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 36, height: 36, borderRadius: 10 },
  actions: { flexDirection: 'row', gap: 8, marginHorizontal: 12 },
  button: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
