import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { useKhatmList } from '@/components/khatm-hooks';
import { PressableScale } from '@/components/pressable-scale';
import { useBottomPad } from '@/components/safe-area';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { createKhatm } from '@/db/khatm';

/** All khatm lists, with Recite and Edit, and a button to create a new one. */
export default function KhatmListScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const bottomPad = useBottomPad(24);
  const list = useKhatmList();

  if (!list) return <StatusView loading message={t('loading')} />;

  const createNew = async () => {
    const id = await createKhatm(t('newKhatmTitle'));
    router.push({ pathname: '/khatm/edit/[id]', params: { id: String(id) } });
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}>
      <Text style={{ color: colors.textMuted, lineHeight: 21 }}>{t('khatmIntro')}</Text>
      {list.map((k, i) => (
        <Card key={k.id} index={i}>
          <View style={styles.row}>
            <Icon name="khatm" color={colors.accent} size={22} />
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {k.title}
            </Text>
          </View>
          <Text style={{ color: colors.textMuted }}>
            {t('khatmItems', { count: k.items.length })}
          </Text>
          <View style={styles.buttons}>
            <PressableScale
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/khatm/[id]', params: { id: String(k.id) } })}
              style={[styles.primary, { backgroundColor: colors.accent }]}
            >
              <Icon name="play" color={colors.accentText} size={18} />
              <Text style={{ color: colors.accentText, fontWeight: '700' }}>{t('recite')}</Text>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: '/khatm/edit/[id]', params: { id: String(k.id) } })
              }
              style={[styles.secondary, { borderColor: colors.accent }]}
            >
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{t('edit')}</Text>
            </PressableScale>
          </View>
        </Card>
      ))}
      <PressableScale
        accessibilityRole="button"
        onPress={() => void createNew()}
        style={[styles.newButton, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 16 }}>
          + {t('newKhatm')}
        </Text>
      </PressableScale>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 18, fontWeight: '700' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  secondary: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, borderWidth: 1.5 },
  newButton: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
  },
});
