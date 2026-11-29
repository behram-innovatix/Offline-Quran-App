import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useThemeColors } from '@/components/theme';
import { HISTORY } from '@/content/learn/history';
import { useBottomPad } from '@/components/safe-area';

/** An expandable timeline of the history of the Quran. */
export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const bottomPad = useBottomPad(40);
  const colors = useThemeColors();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const [open, setOpen] = useState<string | null>(HISTORY[0]?.id ?? null);

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}>
      <Text style={[styles.intro, { color: colors.textMuted }]}>{t('historyHint')}</Text>
      {HISTORY.map((s, i) => {
        const isOpen = open === s.id;
        const last = i === HISTORY.length - 1;
        return (
          <View key={s.id} style={styles.item}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: isOpen ? colors.accent : colors.card,
                    borderColor: colors.accent,
                  },
                ]}
              >
                <Text
                  style={{
                    color: isOpen ? colors.accentText : colors.accent,
                    fontWeight: '700',
                    fontSize: 12,
                  }}
                >
                  {i + 1}
                </Text>
              </View>
              {!last ? <View style={[styles.line, { backgroundColor: colors.border }]} /> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpen(isOpen ? null : s.id)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={{ color: colors.accent, fontWeight: '600', fontSize: 13 }}>
                {s.when[lang]}
              </Text>
              <Text style={[styles.title, { color: colors.text }]}>{s.title[lang]}</Text>
              {isOpen ? (
                <Text style={[styles.body, { color: colors.text }]}>{s.body[lang]}</Text>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingBottom: 40 },
  intro: { lineHeight: 22, marginBottom: 12 },
  item: { flexDirection: 'row', gap: 12 },
  rail: { width: 30, alignItems: 'center' },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { width: 2, flex: 1, marginVertical: 2 },
  card: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
    gap: 4,
  },
  title: { fontSize: 17, fontWeight: '700' },
  body: { lineHeight: 24, marginTop: 6, fontSize: 15 },
});
