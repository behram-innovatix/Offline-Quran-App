import { useRecyclingState } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { splitAtWord, useHighlight } from '@/audio/timings';
import { toArabicIndicDigits } from '@/content/ayah-lookup';
import { TRANSLATION_DIRECTION } from '@/content/translations';
import type { AyahWithTranslation, TranslationId } from '@/content/types';

import { Icon } from './icon';
import { QURAN_FONT_FAMILY, useThemeColors } from './theme';

interface Props {
  ayah: AyahWithTranslation;
  /** Which translation the row shows (null = off). */
  edition: TranslationId | null;
  arabicFontSize: number;
  bookmarked?: boolean;
  hasNote?: boolean;
  /** Long-press opens the ayah actions (bookmark, note). */
  onLongPress?: (ayah: AyahWithTranslation) => void;
}

/**
 * Quran text with the word currently being recited highlighted. The text is the
 * unchanged source text; it is only split into spans at the aligned character offsets.
 * Use inside a <Text> that sets the font.
 */
export function HighlightedText({
  text,
  surah,
  ayah,
  highlightColor,
}: {
  text: string;
  surah: number;
  /** 0 = basmala header */
  ayah: number;
  highlightColor: string;
}) {
  const range = useHighlight((s) =>
    s.current?.surah === surah && s.current.ayah === ayah
      ? `${s.current.charStart}:${s.current.charEnd}`
      : null,
  );
  if (!range) return <>{text}</>;
  const [start, end] = range.split(':').map(Number) as [number, number];
  const [before, word, after] = splitAtWord(text, start, end);
  return (
    <>
      {before}
      <Text style={{ color: highlightColor }}>{word}</Text>
      {after}
    </>
  );
}

/**
 * One ayah: the KFGQPC Uthmani text (unchanged, in the KFGQPC font), its number
 * marker, and optionally the translation line with its footnotes.
 */
export function AyahRow({
  ayah,
  edition,
  arabicFontSize,
  bookmarked = false,
  hasNote = false,
  onLongPress,
}: Props) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  // Resets when FlashList recycles this row for another ayah.
  const [showFootnotes, setShowFootnotes] = useRecyclingState(false, [ayah.id]);
  const translationDirection = edition ? TRANSLATION_DIRECTION[edition] : 'ltr';
  // Re-renders only when recitation enters or leaves this ayah.
  const isReciting = useHighlight(
    (s) => s.current?.surah === ayah.surah && s.current.ayah === ayah.ayah,
  );

  return (
    <Pressable
      onLongPress={onLongPress ? () => onLongPress(ayah) : undefined}
      delayLongPress={350}
      accessibilityHint={
        onLongPress ? t('ayahActions', { surah: ayah.surah, ayah: ayah.ayah }) : undefined
      }
      style={[
        styles.container,
        { borderBottomColor: colors.border },
        isReciting && { backgroundColor: colors.chip },
      ]}
      testID={`ayah-${ayah.surah}-${ayah.ayah}`}
    >
      {bookmarked || hasNote ? (
        <View style={styles.markers}>
          {bookmarked ? <Icon name="bookmark" color={colors.accent} size={16} /> : null}
          {hasNote ? <Icon name="note" color={colors.accent} size={16} /> : null}
        </View>
      ) : null}
      <Text
        style={[
          styles.arabic,
          {
            color: colors.text,
            fontFamily: QURAN_FONT_FAMILY,
            fontSize: arabicFontSize,
            lineHeight: arabicFontSize * 1.9,
          },
        ]}
      >
        <HighlightedText
          text={ayah.textUthmani}
          surah={ayah.surah}
          ayah={ayah.ayah}
          highlightColor={colors.accent}
        />
        <Text style={{ color: colors.accent }}> {toArabicIndicDigits(ayah.ayah)}</Text>
      </Text>

      {ayah.sajda ? (
        <Text style={[styles.meta, { color: colors.accent }]}>{t('sajda')}</Text>
      ) : null}

      {edition && ayah.translation ? (
        <View style={styles.translationBlock}>
          <Text
            style={[
              styles.translation,
              {
                color: colors.text,
                writingDirection: translationDirection,
                textAlign: translationDirection === 'rtl' ? 'right' : 'left',
              },
            ]}
          >
            {ayah.translation}
          </Text>

          {ayah.footnotes ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowFootnotes((v) => !v)}
                hitSlop={8}
              >
                <Text style={[styles.footnoteToggle, { color: colors.accent }]}>
                  {showFootnotes ? t('hideFootnotes') : t('showFootnotes')}
                </Text>
              </Pressable>
              {showFootnotes ? (
                <Text
                  style={[
                    styles.footnotes,
                    {
                      color: colors.textMuted,
                      writingDirection: translationDirection,
                      textAlign: translationDirection === 'rtl' ? 'right' : 'left',
                    },
                  ]}
                >
                  {ayah.footnotes}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  arabic: {
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  markers: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  meta: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
  translationBlock: {
    marginTop: 10,
  },
  translation: {
    fontSize: 16,
    lineHeight: 26,
  },
  footnoteToggle: {
    fontSize: 13,
    marginTop: 6,
    fontWeight: '600',
  },
  footnotes: {
    fontSize: 13,
    lineHeight: 21,
    marginTop: 4,
  },
});
