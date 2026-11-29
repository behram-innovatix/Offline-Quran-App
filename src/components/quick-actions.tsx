import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { raised } from './card';
import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { useThemeColors } from './theme';

/** Compact, content-sized shortcut buttons in a horizontal row. */
export function QuickActions() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const items: { icon: IconName; label: string; go: () => void }[] = [
    { icon: 'tasbeeh', label: t('tasbeeh'), go: () => router.push('/tasbeeh') },
    { icon: 'khatm', label: t('khatm'), go: () => router.push('/khatm') },
    { icon: 'bookmark', label: t('bookmarks'), go: () => router.push('/bookmarks') },
    { icon: 'headphones', label: t('recitations'), go: () => router.push('/recitations') },
    { icon: 'qibla', label: t('qibla'), go: () => router.push('/qibla') },
    { icon: 'chart', label: t('quranAtAGlance'), go: () => router.push('/learn/facts') },
    { icon: 'quiz', label: t('quizTitle'), go: () => router.push('/learn/quiz') },
    { icon: 'history', label: t('historyOfQuran'), go: () => router.push('/learn/history') },
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map((it, i) => (
        <Animated.View
          key={it.label}
          entering={FadeInRight.delay(i * 50)
            .springify()
            .damping(18)}
        >
          <PressableScale
            accessibilityRole="button"
            onPress={it.go}
            style={[
              styles.pill,
              { backgroundColor: colors.card, borderColor: colors.border },
              raised(colors.shadow),
            ]}
          >
            <Icon name={it.icon} color={colors.accent} size={20} />
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }}>{it.label}</Text>
          </PressableScale>
        </Animated.View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10, paddingVertical: 6, paddingHorizontal: 12 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
