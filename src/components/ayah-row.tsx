import { useRecyclingState } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { splitAtWord, useHighlight } from '@/audio/timings';
import { toArabicIndicDigits } from '@/content/ayah-lookup';
import { TRANSLATION_DIRECTION } from '@/content/translations';
import type { AyahWithTranslation, TranslationId } from '@/content/types';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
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
  /** Tapping the bookmark icon. */
  onToggleBookmark?: (ayah: AyahWithTranslation) => void;
  /** Tapping the note icon. */
  onOpenNote?: (ayah: AyahWithTranslation) => void;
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
}: {
  text: string;
  surah: number;
  /** 0 = basmala header */
  ayah: number;
}) {
  const colors = useThemeColors();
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
      <Text style={{ color: colors.highlightText, backgroundColor: colors.highlight }}>{word}</Text>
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
  onToggleBookmark,
  onOpenNote,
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
        {
          borderBottomColor: colors.border,
          borderLeftColor: bookmarked ? colors.accent : 'transparent',
        },
        isReciting && { backgroundColor: colors.recitingAyah },
      ]}
      testID={`ayah-${ayah.surah}-${ayah.ayah}`}
    >
      <View style={styles.actions}>
        <View style={[styles.refChip, { backgroundColor: colors.chip }]}>
          <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>
            {ayah.surah}:{ayah.ayah}
          </Text>
        </View>
        <View style={styles.actionButtons}>
          {onOpenNote ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={hasNote ? t('editNote') : t('addNote')}
              hitSlop={8}
              scaleTo={0.85}
              onPress={() => onOpenNote(ayah)}
              style={[styles.iconButton, hasNote && { backgroundColor: colors.chip }]}
              testID={`note-${ayah.surah}-${ayah.ayah}`}
            >
              <Icon name="note" color={hasNote ? colors.accent : colors.textMuted} size={18} />
            </PressableScale>
          ) : null}
          {onToggleBookmark ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={bookmarked ? t('removeBookmark') : t('addBookmark')}
              accessibilityState={{ selected: bookmarked }}
              hitSlop={8}
              scaleTo={0.85}
              onPress={() => onToggleBookmark(ayah)}
              style={[styles.iconButton, bookmarked && { backgroundColor: colors.accent }]}
              testID={`bookmark-${ayah.surah}-${ayah.ayah}`}
            >
              <Icon
                name="bookmark"
                color={bookmarked ? colors.accentText : colors.textMuted}
                size={18}
              />
            </PressableScale>
          ) : null}
        </View>
      </View>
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
        <HighlightedText text={ayah.textUthmani} surah={ayah.surah} ayah={ayah.ayah} />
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
    borderLeftWidth: 4,
  },
  arabic: {
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  actionButtons: { flexDirection: 'row', gap: 6 },
  refChip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
