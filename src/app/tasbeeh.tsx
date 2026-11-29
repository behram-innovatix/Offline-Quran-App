import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';

import { Card, raised } from '@/components/card';
import { ChoiceChips } from '@/components/choice-chips';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { useBottomPad } from '@/components/safe-area';
import { useThemeColors } from '@/components/theme';
import { DHIKR_PRESETS, roundProgress, TASBEEH_TARGETS, type TasbeehTarget } from '@/content/dhikr';
import { useTasbeeh } from '@/store/tasbeeh-store';

const BUTTON = 220;

/** A simple digital tasbeeh: tap to count toward a target. */
export default function TasbeehScreen() {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const bottomPad = useBottomPad(24);
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const {
    custom,
    selectedId,
    count,
    target,
    totals,
    tap,
    reset,
    select,
    setTarget,
    addCustom,
    removeCustom,
  } = useTasbeeh();
  const [newText, setNewText] = useState('');

  const preset = DHIKR_PRESETS.find((d) => d.id === selectedId);
  const own = custom.find((c) => c.id === selectedId);
  const progress = roundProgress(count, target);
  const rounds = target > 0 ? Math.floor(count / target) : 0;

  const onTap = () => {
    const roundDone = tap();
    Vibration.vibrate(roundDone ? 400 : 12);
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {[
          ...DHIKR_PRESETS.map((d) => ({ id: d.id, label: d.transliteration })),
          ...custom.map((c) => ({ id: c.id, label: c.text })),
        ].map((d) => {
          const active = d.id === selectedId;
          return (
            <PressableScale
              key={d.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => select(d.id)}
              style={[styles.chip, { backgroundColor: active ? colors.accent : colors.chip }]}
            >
              <Text
                numberOfLines={1}
                style={{ color: active ? colors.accentText : colors.text, fontWeight: '600' }}
              >
                {d.label}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      <View style={styles.center}>
        {preset ? (
          <>
            <Text style={[styles.arabic, { color: colors.text }]}>{preset.arabic}</Text>
            <Text style={{ color: colors.textMuted }}>
              {preset.transliteration} · {preset.meaning[lang]}
            </Text>
          </>
        ) : own ? (
          <Text style={[styles.ownText, { color: colors.text }]}>{own.text}</Text>
        ) : null}

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('tasbeehTap')}
          onPress={onTap}
          scaleTo={0.94}
          style={[styles.button, { backgroundColor: colors.accent }, raised(colors.shadow)]}
        >
          <Text style={[styles.count, { color: colors.accentText }]}>{count}</Text>
          <Text style={{ color: colors.accentText, opacity: 0.85 }}>
            {target > 0 ? `/ ${target}` : t('tasbeehTap')}
          </Text>
        </PressableScale>

        {target > 0 ? (
          <View style={[styles.track, { backgroundColor: colors.chip }]}>
            <View
              style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.accent }]}
            />
          </View>
        ) : null}
        <Text style={{ color: colors.textMuted }}>
          {target > 0 ? `${t('tasbeehRounds', { n: rounds })} · ` : ''}
          {t('tasbeehTotal', { n: (totals[selectedId] ?? 0).toLocaleString() })}
        </Text>

        <PressableScale
          accessibilityRole="button"
          onPress={reset}
          style={[styles.reset, { borderColor: colors.border, backgroundColor: colors.card }]}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>{t('tasbeehReset')}</Text>
        </PressableScale>
      </View>

      <Card title={t('tasbeehTarget')}>
        <ChoiceChips<string>
          accessibilityLabel={t('tasbeehTarget')}
          choices={TASBEEH_TARGETS.map((n) => ({
            value: String(n),
            label: n === 0 ? '∞' : String(n),
          }))}
          selected={String(target)}
          onSelect={(v) => setTarget(Number(v) as TasbeehTarget)}
        />
      </Card>

      <Card title={t('tasbeehOwn')}>
        <View style={styles.addRow}>
          <TextInput
            value={newText}
            onChangeText={setNewText}
            placeholder={t('tasbeehOwnPlaceholder')}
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
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('add')}
            onPress={() => {
              addCustom(newText);
              setNewText('');
            }}
            style={[styles.addButton, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.accentText, fontWeight: '700' }}>{t('add')}</Text>
          </PressableScale>
        </View>
        {own ? (
          <PressableScale
            accessibilityRole="button"
            onPress={() => removeCustom(own.id)}
            style={styles.removeRow}
          >
            <Icon name="delete" color={colors.danger} size={18} />
            <Text style={{ color: colors.danger }}>{t('tasbeehRemove')}</Text>
          </PressableScale>
        ) : null}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 16 },
  chips: { gap: 8, paddingVertical: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, maxWidth: 220 },
  center: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  arabic: { fontSize: 34, writingDirection: 'rtl', textAlign: 'center' },
  ownText: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  count: { fontSize: 64, fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { width: '70%', height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8 },
  reset: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 999, borderWidth: 1 },
  addRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  addButton: { paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12 },
  removeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
});
