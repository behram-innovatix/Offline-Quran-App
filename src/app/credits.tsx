import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AUDIO_LICENSE, RECITERS } from '@/audio/manifest';
import { StatusView } from '@/components/status-view';
import { useThemeColors } from '@/components/theme';
import type { ContentSource } from '@/content/types';
import { getContentSources } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useBottomPad } from '@/components/safe-area';

/**
 * Names every content source, translator, version and license. The data comes
 * from the `sources` table the pipeline writes, so it always matches the
 * bundled content.
 */
export default function CreditsScreen() {
  const { t } = useTranslation();
  const bottomPad = useBottomPad(24);
  const colors = useThemeColors();
  const sources = useQuery(getContentSources, []);

  if (sources.status === 'loading') return <StatusView loading message={t('loading')} />;
  if (sources.status === 'error') return <StatusView message={t('loadError')} />;

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}>
      <Text style={{ color: colors.text, lineHeight: 22 }}>{t('creditsIntro')}</Text>
      {sources.data.map((s) => (
        <SourceCard key={s.id} source={s} />
      ))}
      {RECITERS.map((r) => (
        <SourceCard
          key={r.id}
          source={{
            id: `audio-${r.id}`,
            title: `${r.nameEnglish} (${r.nameArabic})`,
            publisher: r.sourceNote,
            version: 'Hafs',
            url: 'https://www.mp3quran.net',
            licenseName: AUDIO_LICENSE.name,
            licenseUrl: AUDIO_LICENSE.url,
            licenseTerms: AUDIO_LICENSE.terms,
            notice: null,
          }}
        />
      ))}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>{t('softwareTitle')}</Text>
        <Text style={{ color: colors.textMuted, lineHeight: 20 }}>{t('softwareText')}</Text>
      </View>
    </ScrollView>
  );
}

function SourceCard({ source }: { source: ContentSource }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Source details are shown in their original language (English), as published. */}
      <Text style={[styles.title, { color: colors.text }]}>{source.title}</Text>
      <Text style={{ color: colors.textMuted }}>{source.publisher}</Text>
      <Text style={{ color: colors.text }}>{t('version', { version: source.version })}</Text>
      <Text style={{ color: colors.text }}>
        {t('license')}: {source.licenseName}
      </Text>
      <Text style={{ color: colors.textMuted, lineHeight: 20 }}>
        {t('terms')}: {source.licenseTerms}
      </Text>
      {source.notice ? (
        <View style={[styles.notice, { backgroundColor: colors.chip }]}>
          <Text style={[styles.noticeLabel, { color: colors.textMuted }]}>{t('sourceNotice')}</Text>
          <Text style={[styles.mono, { color: colors.text }]}>{source.notice}</Text>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => void Linking.openURL(source.url)}
        hitSlop={8}
      >
        <Text style={{ color: colors.accent, fontWeight: '600' }}>
          {t('openLink')}: {source.url.replace(/^https:\/\//, '').split('?')[0]}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 16 },
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  title: { fontSize: 16, fontWeight: '700' },
  notice: { padding: 10, borderRadius: 8, marginTop: 4 },
  noticeLabel: { fontSize: 12, marginBottom: 4 },
  mono: { fontFamily: 'monospace', fontSize: 11, lineHeight: 16, writingDirection: 'ltr' },
});
