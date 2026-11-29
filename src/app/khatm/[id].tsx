import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';

import { raised } from '@/components/card';
import { Icon } from '@/components/icon';
import { ayahItemLabel, useKhatm } from '@/components/khatm-hooks';
import { PressableScale } from '@/components/pressable-scale';
import { useBottomPad } from '@/components/safe-area';
import { StatusView } from '@/components/status-view';
import { QURAN_FONT_FAMILY, useThemeColors } from '@/components/theme';
import { toArabicIndicDigits } from '@/content/ayah-lookup';
import { reciteProgress, reciteTap, type ReciteState } from '@/content/khatm-defaults';
import { TRANSLATION_DIRECTION } from '@/content/translations';
import type { Surah } from '@/content/types';
import { getAyahs, getSurahs } from '@/db/content-db';
import type { KhatmItem } from '@/db/khatm';
import { useQuery } from '@/db/use-query';
import { ARABIC_FONT_SIZES, useSettings } from '@/store/settings-store';

/** Recite a khatm item by item, tapping once per recitation. */
export default function KhatmReciteScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string }>();
  const khatm = useKhatm(Number(params.id));
  const surahs = useQuery(getSurahs, []);

  if (khatm === undefined || surahs.status !== 'ready') {
    return <StatusView loading message={t('loading')} />;
  }
  if (khatm === null) return <StatusView message={t('khatmNotFound')} />;
  return (
    <>
      <Stack.Screen options={{ title: khatm.title }} />
      <Recite id={khatm.id} items={khatm.items} surahs={surahs.data} />
    </>
  );
}

function Recite({ id, items, surahs }: { id: number; items: KhatmItem[]; surahs: Surah[] }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const bottomPad = useBottomPad(12);
  const [state, setState] = useState<ReciteState>({ index: 0, done: 0 });
  const [finished, setFinished] = useState(false);
  const repeats = items.map((i) => i.repeat);
  const item = items[state.index];

  if (items.length === 0) return <StatusView message={t('khatmEmpty')} />;

  if (finished || !item) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Icon name="check" color={colors.accent} size={56} />
        <Text style={[styles.finishedTitle, { color: colors.text }]}>{t('khatmFinished')}</Text>
        <Text style={{ color: colors.textMuted }}>{t('khatmFinishedHint')}</Text>
        <PressableScale
          accessibilityRole="button"
          onPress={() => {
            setState({ index: 0, done: 0 });
            setFinished(false);
          }}
          style={[styles.primary, { backgroundColor: colors.accent }]}
        >
          <Text style={{ color: colors.accentText, fontWeight: '700' }}>{t('startAgain')}</Text>
        </PressableScale>
      </View>
    );
  }

  const tap = () => {
    const r = reciteTap(state, repeats);
    Vibration.vibrate(r.state.index !== state.index ? 60 : 12);
    setState(r.state);
    if (r.finished) setFinished(true);
  };
  const progress = reciteProgress(state, repeats);

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.track, { backgroundColor: colors.chip }]}>
        <View style={{ width: `${progress * 100}%`, height: 4, backgroundColor: colors.accent }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={{ color: colors.textMuted, fontWeight: '600' }}>
          {t('itemOf', { n: state.index + 1, total: items.length })}
        </Text>
        {item.kind === 'ayahs' ? (
          <AyahsItem item={item} surahs={surahs} />
        ) : (
          <DuaItem item={item} khatmId={id} />
        )}
      </ScrollView>
      <View
        style={[
          styles.tapBar,
          { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: bottomPad },
          raised(colors.shadow),
        ]}
      >
        <Text style={{ color: colors.textMuted }}>{t('khatmTapHint')}</Text>
        <PressableScale
          accessibilityRole="button"
          onPress={tap}
          scaleTo={0.95}
          style={[styles.tapButton, { backgroundColor: colors.accent }]}
        >
          <Text style={{ color: colors.accentText, fontWeight: '800', fontSize: 18 }}>
            {t('recited')} ·{' '}
            {t('repeatOf', { done: state.done + 1, total: Math.max(1, item.repeat) })}
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}

/** Quran ayahs of an item: text from the verified database, never typed. */
function AyahsItem({ item, surahs }: { item: KhatmItem; surahs: Surah[] }) {
  const colors = useThemeColors();
  const translation = useSettings((s) => s.translation);
  const fontSize = ARABIC_FONT_SIZES[useSettings((s) => s.arabicFontSize)];
  const edition = translation === 'off' ? null : translation;
  const surah = item.surah ?? 0;
  const ayahs = useQuery((db) => getAyahs(db, surah, edition), [surah, edition]);
  const from = item.ayahFrom ?? 1;
  const to = item.ayahTo ?? Number.MAX_SAFE_INTEGER;
  const dir = edition ? TRANSLATION_DIRECTION[edition] : 'ltr';

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.refPill, { backgroundColor: colors.chip }]}>
        <Text style={{ color: colors.accent, fontWeight: '700' }}>
          {ayahItemLabel(item, surahs)}
        </Text>
      </View>
      {ayahs.status === 'ready'
        ? ayahs.data
            .filter((a) => a.ayah >= from && a.ayah <= to)
            .map((a) => (
              <View key={a.id} style={{ gap: 6 }}>
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: QURAN_FONT_FAMILY,
                    fontSize,
                    lineHeight: fontSize * 1.9,
                    writingDirection: 'rtl',
                    textAlign: 'right',
                  }}
                >
                  {a.textUthmani}
                  <Text style={{ color: colors.accent }}> {toArabicIndicDigits(a.ayah)}</Text>
                </Text>
                {a.translation ? (
                  <Text
                    style={{
                      color: colors.textMuted,
                      lineHeight: 22,
                      writingDirection: dir,
                      textAlign: dir === 'rtl' ? 'right' : 'left',
                    }}
                  >
                    {a.translation}
                  </Text>
                ) : null}
              </View>
            ))
        : null}
    </View>
  );
}

/** The user's own dua (typed by the user). */
function DuaItem({ item, khatmId }: { item: KhatmItem; khatmId: number }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const empty = !item.text;
  return (
    <View style={{ gap: 10 }}>
      <Text style={[styles.duaTitle, { color: colors.text }]}>{item.title || t('yourDua')}</Text>
      {empty ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() =>
            router.push({ pathname: '/khatm/edit/[id]', params: { id: String(khatmId) } })
          }
        >
          <Text style={{ color: colors.accent, lineHeight: 22 }}>{t('yourDuaEmpty')}</Text>
        </PressableScale>
      ) : (
        <Text style={{ color: colors.text, fontSize: 18, lineHeight: 30 }}>{item.text}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 4 },
  content: { padding: 16, gap: 14, paddingBottom: 24 },
  refPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  duaTitle: { fontSize: 20, fontWeight: '700' },
  tapBar: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tapButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 18,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  finishedTitle: { fontSize: 24, fontWeight: '800' },
  primary: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 999, marginTop: 8 },
});
