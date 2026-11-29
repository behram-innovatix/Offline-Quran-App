import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { ayahItemLabel, useKhatm } from '@/components/khatm-hooks';
import { PressableScale } from '@/components/pressable-scale';
import { useBottomPad } from '@/components/safe-area';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { QURANIC_DUAS } from '@/content/khatm-defaults';
import type { Surah } from '@/content/types';
import { getSurahs } from '@/db/content-db';
import {
  addKhatmItem,
  deleteKhatm,
  isValidAyahRange,
  moveKhatmItem,
  removeKhatmItem,
  renameKhatm,
  resetDefaultKhatm,
  updateKhatmItem,
  type Khatm,
  type KhatmItem,
} from '@/db/khatm';
import { matchSurahs } from '@/db/search';
import { useQuery } from '@/db/use-query';

/** Edit a khatm: title, items (order, repeats, removal) and adding ayahs or duas. */
export default function KhatmEditScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string }>();
  const khatm = useKhatm(Number(params.id));
  const surahs = useQuery(getSurahs, []);
  if (khatm === undefined || surahs.status !== 'ready') {
    return <StatusView loading message={t('loading')} />;
  }
  if (khatm === null) return <StatusView message={t('khatmNotFound')} />;
  return <Editor khatm={khatm} surahs={surahs.data} />;
}

function Editor({ khatm, surahs }: { khatm: Khatm; surahs: Surah[] }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const bottomPad = useBottomPad(32);
  const [title, setTitle] = useState(khatm.title);

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: t('edit') }} />
      <Card title={t('khatmTitle')}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          onEndEditing={() => void renameKhatm(khatm.id, title)}
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
          ]}
        />
      </Card>

      {khatm.items.map((item, i) => (
        <ItemEditor
          key={item.id}
          item={item}
          khatmId={khatm.id}
          surahs={surahs}
          first={i === 0}
          last={i === khatm.items.length - 1}
        />
      ))}

      <AddAyahs khatmId={khatm.id} surahs={surahs} />
      <AddQuranicDua khatmId={khatm.id} surahs={surahs} />
      <AddOwnDua khatmId={khatm.id} />

      {khatm.isDefault ? (
        <PressableScale accessibilityRole="button" onPress={() => void resetDefaultKhatm(khatm.id)}>
          <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{t('resetDefault')}</Text>
        </PressableScale>
      ) : (
        <PressableScale
          accessibilityRole="button"
          onPress={() => {
            void deleteKhatm(khatm.id);
            router.back();
          }}
        >
          <Text style={{ color: colors.danger, fontWeight: '600' }}>{t('deleteKhatm')}</Text>
        </PressableScale>
      )}
    </ScrollView>
  );
}

function ItemEditor({
  item,
  khatmId,
  surahs,
  first,
  last,
}: {
  item: KhatmItem;
  khatmId: number;
  surahs: Surah[];
  first: boolean;
  last: boolean;
}) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [duaTitle, setDuaTitle] = useState(item.title ?? '');
  const [duaText, setDuaText] = useState(item.text ?? '');

  return (
    <Card>
      <View style={styles.itemHead}>
        <Icon name={item.kind === 'ayahs' ? 'quran' : 'note'} color={colors.accent} size={18} />
        <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={2}>
          {item.kind === 'ayahs' ? ayahItemLabel(item, surahs) : item.title || t('yourDua')}
        </Text>
        <SmallButton
          icon="up"
          label={t('moveUp')}
          disabled={first}
          onPress={() => void moveKhatmItem(khatmId, item.id, -1)}
        />
        <SmallButton
          icon="down"
          label={t('moveDown')}
          disabled={last}
          onPress={() => void moveKhatmItem(khatmId, item.id, 1)}
        />
        <SmallButton
          icon="delete"
          label={t('removeItem')}
          onPress={() => void removeKhatmItem(khatmId, item.id)}
          danger
        />
      </View>

      {item.kind === 'dua' ? (
        <>
          <TextInput
            value={duaTitle}
            onChangeText={setDuaTitle}
            onEndEditing={() => void updateKhatmItem(khatmId, item.id, { title: duaTitle })}
            placeholder={t('duaTitlePlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.background,
              },
            ]}
          />
          <TextInput
            value={duaText}
            onChangeText={setDuaText}
            onEndEditing={() => void updateKhatmItem(khatmId, item.id, { text: duaText })}
            placeholder={t('duaTextPlaceholder')}
            placeholderTextColor={colors.textMuted}
            multiline
            style={[
              styles.input,
              styles.multiline,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.background,
              },
            ]}
          />
        </>
      ) : null}

      <View style={styles.repeatRow}>
        <Text style={{ color: colors.textMuted }}>{t('repeat')}</Text>
        <SmallButton
          icon="minus"
          label="-"
          disabled={item.repeat <= 1}
          onPress={() => void updateKhatmItem(khatmId, item.id, { repeat: item.repeat - 1 })}
        />
        <Text style={[styles.repeatValue, { color: colors.text }]}>×{item.repeat}</Text>
        <SmallButton
          icon="plus"
          label="+"
          onPress={() => void updateKhatmItem(khatmId, item.id, { repeat: item.repeat + 1 })}
        />
      </View>
    </Card>
  );
}

function SmallButton({
  icon,
  label,
  onPress,
  disabled = false,
  danger = false,
}: {
  icon: 'up' | 'down' | 'delete' | 'plus' | 'minus';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      scaleTo={0.85}
      style={[styles.smallButton, { backgroundColor: colors.chip, opacity: disabled ? 0.35 : 1 }]}
    >
      <Icon name={icon} color={danger ? colors.danger : colors.text} size={18} />
    </PressableScale>
  );
}

function AddAyahs({ khatmId, surahs }: { khatmId: number; surahs: Surah[] }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [query, setQuery] = useState('');
  const [surah, setSurah] = useState<Surah | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const matches = surah ? [] : matchSurahs(surahs, query, 5);

  const add = async () => {
    if (!surah) return;
    const start = from.trim() === '' ? 1 : Number(from);
    const end = to.trim() === '' ? (from.trim() === '' ? null : start) : Number(to);
    if (!isValidAyahRange(start, end, surah.ayahCount)) {
      setError(t('invalidRange', { n: surah.ayahCount }));
      return;
    }
    await addKhatmItem(khatmId, {
      kind: 'ayahs',
      surah: surah.number,
      ayahFrom: start,
      ayahTo: end,
      repeat: 1,
    });
    setSurah(null);
    setQuery('');
    setFrom('');
    setTo('');
    setError(null);
  };

  return (
    <Card title={t('addAyahs')}>
      {surah ? (
        <>
          <PressableScale accessibilityRole="button" onPress={() => setSurah(null)}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
              {surah.number}. {surah.nameTransliterated} ·{' '}
              {t('ayahCount', { count: surah.ayahCount })}
            </Text>
          </PressableScale>
          <View style={styles.rangeRow}>
            <TextInput
              value={from}
              onChangeText={setFrom}
              placeholder={t('fromAyah')}
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={[
                styles.input,
                styles.half,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <TextInput
              value={to}
              onChangeText={setTo}
              placeholder={t('toAyah')}
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={[
                styles.input,
                styles.half,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t('rangeHint')}</Text>
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          <PressableScale
            accessibilityRole="button"
            onPress={() => void add()}
            style={[styles.addButton, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.accentText, fontWeight: '700' }}>{t('add')}</Text>
          </PressableScale>
        </>
      ) : (
        <>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('chooseSurah')}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.background,
              },
            ]}
          />
          {matches.map((s) => (
            <PressableScale
              key={s.number}
              accessibilityRole="button"
              onPress={() => setSurah(s)}
              style={styles.matchRow}
            >
              <Text style={{ color: colors.text }}>
                {s.number}. {s.nameTransliterated}
              </Text>
              <Text style={{ color: colors.text, writingDirection: 'rtl' }}>{s.nameArabic}</Text>
            </PressableScale>
          ))}
        </>
      )}
    </Card>
  );
}

function AddQuranicDua({ khatmId, surahs }: { khatmId: number; surahs: Surah[] }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  return (
    <Card title={t('addQuranDua')}>
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t('quranDuaHint')}</Text>
      <View style={styles.duaChips}>
        {QURANIC_DUAS.map((d) => {
          const s = surahs.find((x) => x.number === d.surah);
          return (
            <PressableScale
              key={`${d.surah}:${d.ayah}`}
              accessibilityRole="button"
              onPress={() =>
                void addKhatmItem(khatmId, {
                  kind: 'ayahs',
                  surah: d.surah,
                  ayahFrom: d.ayah,
                  ayahTo: d.ayah,
                  repeat: 1,
                })
              }
              style={[styles.duaChip, { backgroundColor: colors.chip }]}
            >
              <Text style={{ color: colors.accent, fontWeight: '600' }}>
                + {s?.nameTransliterated} {d.surah}:{d.ayah}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </Card>
  );
}

function AddOwnDua({ khatmId }: { khatmId: number }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  return (
    <Card title={t('addOwnDua')}>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder={t('duaTitlePlaceholder')}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
        ]}
      />
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t('duaTextPlaceholder')}
        placeholderTextColor={colors.textMuted}
        multiline
        style={[
          styles.input,
          styles.multiline,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
        ]}
      />
      <PressableScale
        accessibilityRole="button"
        disabled={text.trim().length === 0}
        onPress={() => {
          void addKhatmItem(khatmId, { kind: 'dua', title, text, repeat: 1 });
          setTitle('');
          setText('');
        }}
        style={[
          styles.addButton,
          { backgroundColor: colors.accent, opacity: text.trim() ? 1 : 0.5 },
        ]}
      >
        <Text style={{ color: colors.accentText, fontWeight: '700' }}>{t('add')}</Text>
      </PressableScale>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 14 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  smallButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  repeatValue: { fontSize: 18, fontWeight: '800', minWidth: 44, textAlign: 'center' },
  rangeRow: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  addButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  matchRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  duaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  duaChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
});
