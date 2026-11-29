import { FlashList } from '@shopify/flash-list';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  downloadKey,
  OfflineError,
  usedBytes,
  useDownloads,
  VerificationError,
} from '@/audio/downloads';
import { formatBytes, getReciter, RECITERS, surahFileFor } from '@/audio/manifest';
import { ChoiceChips } from '@/components/choice-chips';
import { Icon } from '@/components/icon';
import { useThemeColors } from '@/components/theme';
import type { Surah } from '@/content/types';
import { getSurahs } from '@/db/content-db';
import { useQuery } from '@/db/use-query';
import { useSettings } from '@/store/settings-store';
import { useBottomPad } from '@/components/safe-area';

/** Choose the reciter and manage downloaded surahs. */
export default function RecitationsScreen() {
  const { t, i18n } = useTranslation();
  const bottomPad = useBottomPad(16);
  const colors = useThemeColors();
  const reciterId = useSettings((s) => s.reciterId);
  const setReciterId = useSettings((s) => s.setReciterId);
  const statuses = useDownloads((s) => s.statuses);
  const surahs = useQuery(getSurahs, []);
  const [message, setMessage] = useState<string | null>(null);
  const startAll = useDownloads((s) => s.startAll);
  const removeAll = useDownloads((s) => s.removeAll);
  const reciter = getReciter(reciterId);

  const downloadAll = async () => {
    setMessage(null);
    try {
      await startAll(reciterId);
    } catch (err) {
      setMessage(err instanceof OfflineError ? t('offlineDownloadMessage') : t('downloadFailed'));
    }
  };
  // Recomputed whenever download statuses change.
  const used = statuses ? usedBytes(reciterId) : 0;

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.textMuted }]}>{t('reciter')}</Text>
        <ChoiceChips
          accessibilityLabel={t('reciter')}
          choices={RECITERS.map((r) => ({
            value: r.id,
            label: i18n.language === 'ar' ? r.nameArabic : r.nameEnglish,
          }))}
          selected={reciterId}
          onSelect={setReciterId}
        />
        <Text style={{ color: colors.textMuted }}>
          {t('storageUsed', { size: formatBytes(used) })}
          {reciter ? ` / ${formatBytes(reciter.totalBytes)}` : ''}
        </Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void downloadAll()}
            style={[styles.actionButton, { backgroundColor: colors.accent }]}
          >
            <Icon name="download" color={colors.accentText} size={18} />
            <Text style={{ color: colors.accentText, fontWeight: '600' }}>{t('downloadAll')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => removeAll(reciterId)}
            style={[styles.actionButton, { backgroundColor: colors.chip }]}
          >
            <Text style={{ color: colors.text, fontWeight: '600' }}>{t('deleteAll')}</Text>
          </Pressable>
        </View>
        {message ? <Text style={{ color: colors.danger, lineHeight: 20 }}>{message}</Text> : null}
      </View>
      <FlashList
        contentContainerStyle={{ paddingBottom: bottomPad }}
        data={surahs.status === 'ready' ? surahs.data : []}
        keyExtractor={(s) => String(s.number)}
        extraData={statuses}
        renderItem={({ item }) => (
          <DownloadRow surah={item} reciterId={reciterId} onMessage={setMessage} />
        )}
      />
    </View>
  );
}

function DownloadRow({
  surah,
  reciterId,
  onMessage,
}: {
  surah: Surah;
  reciterId: string;
  onMessage: (m: string | null) => void;
}) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const status =
    useDownloads((s) => s.statuses[downloadKey(reciterId, surah.number)]) ??
    ({ state: 'none' } as const);
  const start = useDownloads((s) => s.start);
  const pause = useDownloads((s) => s.pause);
  const remove = useDownloads((s) => s.remove);
  const reciter = getReciter(reciterId);
  const size = reciter ? (surahFileFor(reciter, surah.number)?.bytes ?? 0) : 0;

  const download = async () => {
    onMessage(null);
    try {
      await start(reciterId, surah.number);
    } catch (err) {
      if (err instanceof OfflineError) onMessage(t('offlineDownloadMessage'));
      else if (err instanceof VerificationError) onMessage(t('verifyFailed'));
      else onMessage(t('downloadFailed'));
    }
  };

  let action: React.ReactNode;
  if (status.state === 'bundled') {
    action = <Icon name="check" color={colors.accent} size={18} />;
  } else if (status.state === 'done') {
    action = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('deleteDownload')}
        hitSlop={8}
        onPress={() => remove(reciterId, surah.number)}
      >
        <Icon name="delete" color={colors.textMuted} />
      </Pressable>
    );
  } else if (status.state === 'downloading') {
    action = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('pause')}
        hitSlop={8}
        onPress={() => void pause(reciterId, surah.number)}
        style={styles.progress}
      >
        <Text style={{ color: colors.accent, fontVariant: ['tabular-nums'] }}>
          {Math.round(status.progress * 100)}%
        </Text>
        <Icon name="pause" color={colors.accent} />
      </Pressable>
    );
  } else if (status.state === 'verifying') {
    action = <ActivityIndicator color={colors.accent} />;
  } else {
    action = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('download')}
        hitSlop={8}
        onPress={() => void download()}
        style={styles.progress}
      >
        {status.state === 'paused' ? (
          <Text style={{ color: colors.textMuted }}>{Math.round(status.progress * 100)}%</Text>
        ) : null}
        <Icon name="download" color={colors.accent} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Text style={[styles.number, { color: colors.textMuted }]}>{surah.number}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>{surah.nameTransliterated}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          {status.state === 'done' ? `${t('downloaded')} · ` : ''}
          {formatBytes(size)}
        </Text>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  label: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  number: { width: 28, fontVariant: ['tabular-nums'] },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
});
