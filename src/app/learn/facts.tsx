import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ChoiceChips } from '@/components/choice-chips';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import { openSurah } from '@/content/navigation';
import {
  getJuzRanges,
  getQuranStats,
  getRevelationOrder,
  getSajdas,
  type QuranStats,
} from '@/db/learn';
import { useQuery } from '@/db/use-query';
import { useBottomPad } from '@/components/safe-area';

type StatKey =
  'surahs' | 'ayahs' | 'words' | 'juz' | 'hizb' | 'manzils' | 'rukus' | 'pages' | 'sajdas';

/** Interactive "Quran at a glance": every number is counted from the bundled, verified data. */
export default function FactsScreen() {
  const { t } = useTranslation();
  const bottomPad = useBottomPad(40);
  const stats = useQuery(getQuranStats, []);
  if (stats.status === 'loading') return <StatusView loading message={t('loading')} />;
  if (stats.status === 'error') return <StatusView message={t('loadError')} />;
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}>
      <StatGrid stats={stats.data} />
      <MeccanMedinan stats={stats.data} />
      <JuzExplorer />
      <Sajdas />
      <RevelationOrder />
    </ScrollView>
  );
}

function StatGrid({ stats }: { stats: QuranStats }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [selected, setSelected] = useState<StatKey>('surahs');
  const tiles: { key: StatKey; n: number | null; label: string; info: string }[] = [
    {
      key: 'surahs',
      n: stats.surahs,
      label: t('statSurahs'),
      info: t('statSurahsInfo', { n: stats.surahs }),
    },
    {
      key: 'ayahs',
      n: stats.ayahs,
      label: t('statAyahs'),
      info: t('statAyahsInfo', { n: stats.ayahs }),
    },
    {
      key: 'words',
      n: stats.words,
      label: t('statWords'),
      info: t('statWordsInfo', { n: stats.words?.toLocaleString() ?? '' }),
    },
    { key: 'juz', n: stats.juz, label: t('statJuz'), info: t('statJuzInfo', { n: stats.juz }) },
    {
      key: 'hizb',
      n: stats.hizbQuarters / 4,
      label: t('statHizb'),
      info: t('statHizbInfo', { n: stats.hizbQuarters / 4, q: stats.hizbQuarters }),
    },
    {
      key: 'manzils',
      n: stats.manzils,
      label: t('statManzils'),
      info: t('statManzilsInfo', { n: stats.manzils }),
    },
    {
      key: 'rukus',
      n: stats.rukus,
      label: t('statRukus'),
      info: t('statRukusInfo', { n: stats.rukus }),
    },
    {
      key: 'pages',
      n: stats.pages,
      label: t('statPages'),
      info: t('statPagesInfo', { n: stats.pages }),
    },
    {
      key: 'sajdas',
      n: stats.sajdas,
      label: t('statSajdas'),
      info: t('statSajdasInfo', { n: stats.sajdas }),
    },
  ];
  const active = tiles.find((x) => x.key === selected);

  return (
    <Card title={t('quranAtAGlance')}>
      <View style={styles.grid}>
        {tiles.map((tile) => {
          const isActive = tile.key === selected;
          return (
            <Pressable
              key={tile.key}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => setSelected(tile.key)}
              style={[
                styles.tile,
                {
                  backgroundColor: isActive ? colors.accent : colors.chip,
                },
              ]}
            >
              <Text
                style={[styles.tileNumber, { color: isActive ? colors.accentText : colors.accent }]}
              >
                {tile.n === null ? '—' : tile.n.toLocaleString()}
              </Text>
              <Text style={{ color: isActive ? colors.accentText : colors.text, fontSize: 13 }}>
                {tile.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {active ? (
        <View
          style={[styles.info, { backgroundColor: colors.background, borderColor: colors.border }]}
        >
          <Text style={{ color: colors.text, lineHeight: 23 }}>{active.info}</Text>
        </View>
      ) : null}
    </Card>
  );
}

function MeccanMedinan({ stats }: { stats: QuranStats }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const share = stats.surahs > 0 ? stats.meccan.surahs / stats.surahs : 0;
  return (
    <Card title={t('meccanVsMedinan')}>
      <View style={[styles.bar, { backgroundColor: colors.chip }]}>
        <View style={{ flex: share, backgroundColor: colors.accent }} />
        <View style={{ flex: 1 - share, backgroundColor: colors.highlight }} />
      </View>
      <Text style={{ color: colors.text }}>
        ● {t('meccanCount', { s: stats.meccan.surahs, a: stats.meccan.ayahs.toLocaleString() })}
      </Text>
      <Text style={{ color: colors.text }}>
        ○ {t('medinanCount', { s: stats.medinan.surahs, a: stats.medinan.ayahs.toLocaleString() })}
      </Text>
      <Text style={{ color: colors.textMuted, lineHeight: 21 }}>{t('meccanInfo')}</Text>
      <Pressable accessibilityRole="button" onPress={() => openSurah(stats.longest.number)}>
        <Text style={[styles.link, { color: colors.accent }]}>
          {t('longestSurah', { name: stats.longest.name, n: stats.longest.ayahs })}
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => openSurah(stats.shortest.number)}>
        <Text style={[styles.link, { color: colors.accent }]}>
          {t('shortestSurah', { name: stats.shortest.name, n: stats.shortest.ayahs })}
        </Text>
      </Pressable>
    </Card>
  );
}

function JuzExplorer() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const ranges = useQuery(getJuzRanges, []);
  const [juz, setJuz] = useState(1);
  if (ranges.status !== 'ready') return null;
  const r = ranges.data.find((x) => x.juz === juz);
  return (
    <Card title={t('juzExplorer')}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.juzRow}
      >
        {ranges.data.map((x) => (
          <Pressable
            key={x.juz}
            accessibilityRole="button"
            onPress={() => setJuz(x.juz)}
            style={[
              styles.juzChip,
              { backgroundColor: x.juz === juz ? colors.accent : colors.chip },
            ]}
          >
            <Text
              style={{ color: x.juz === juz ? colors.accentText : colors.text, fontWeight: '700' }}
            >
              {x.juz}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {r ? (
        <>
          <Text style={{ color: colors.text, lineHeight: 22 }}>
            {t('juzRange', {
              start: `${r.start.name} ${r.start.surah}:${r.start.ayah}`,
              end: `${r.end.name} ${r.end.surah}:${r.end.ayah}`,
              count: r.ayahs,
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => openSurah(r.start.surah, r.start.ayah)}
            style={[styles.button, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.accentText, fontWeight: '700' }}>
              {t('openJuz', { n: r.juz })}
            </Text>
          </Pressable>
        </>
      ) : null}
    </Card>
  );
}

function Sajdas() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const sajdas = useQuery(getSajdas, []);
  if (sajdas.status !== 'ready') return null;
  return (
    <Card title={t('sajdaList')}>
      {sajdas.data.map((s, i) => (
        <Pressable
          key={`${s.surah}:${s.ayah}`}
          accessibilityRole="button"
          onPress={() => openSurah(s.surah, s.ayah)}
          style={[styles.listRow, { borderBottomColor: colors.border }]}
        >
          <Text style={[styles.index, { color: colors.textMuted }]}>{i + 1}</Text>
          <Text style={{ color: colors.text, flex: 1 }}>
            {s.name} {s.surah}:{s.ayah}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {s.type === 'obligatory' ? t('sajdaObligatory') : t('sajdaRecommended')}
          </Text>
        </Pressable>
      ))}
    </Card>
  );
}

function RevelationOrder() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const list = useQuery(getRevelationOrder, []);
  const [order, setOrder] = useState<'mushaf' | 'revelation'>('revelation');
  if (list.status !== 'ready') return null;
  const rows =
    order === 'revelation' ? list.data : [...list.data].sort((a, b) => a.number - b.number);
  return (
    <Card title={t('revelationOrder')}>
      <Text style={{ color: colors.textMuted, lineHeight: 21 }}>{t('revelationOrderInfo')}</Text>
      <ChoiceChips
        accessibilityLabel={t('revelationOrder')}
        choices={[
          { value: 'revelation', label: t('byRevelation') },
          { value: 'mushaf', label: t('mushafOrder') },
        ]}
        selected={order}
        onSelect={setOrder}
      />
      {rows.map((s) => (
        <Pressable
          key={s.number}
          accessibilityRole="button"
          onPress={() => openSurah(s.number)}
          style={[styles.listRow, { borderBottomColor: colors.border }]}
        >
          <Text style={[styles.index, { color: colors.textMuted }]}>
            {order === 'revelation' ? s.order : s.number}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>
              {s.number}. {s.name}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {t(s.type === 'Medinan' ? 'medinan' : 'meccan')} ·{' '}
              {order === 'mushaf' ? `${t('revealedNth', { n: s.order })} · ` : ''}
              {t('ayahCount', { count: s.ayahs })}
            </Text>
          </View>
          <Text style={{ color: colors.text, fontSize: 18, writingDirection: 'rtl' }}>
            {s.nameArabic}
          </Text>
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 16, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    flexBasis: '31%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 2,
  },
  tileNumber: { fontSize: 22, fontWeight: '800' },
  info: { padding: 14, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  bar: { height: 16, borderRadius: 8, overflow: 'hidden', flexDirection: 'row' },
  link: { fontWeight: '600', paddingVertical: 4 },
  juzRow: { gap: 8, paddingVertical: 4 },
  juzChip: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  index: { width: 30, fontVariant: ['tabular-nums'] },
});
