import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Card } from '@/components/card';
import { ChoiceChips } from '@/components/choice-chips';
import { HijriDateText } from '@/components/hijri-date-text';
import { useThemeColors } from '@/components/theme';
import { TranslationPicker } from '@/components/translation-picker';
import {
  HIJRI_ADJUSTMENTS,
  useSettings,
  type ArabicFontSize,
  type HijriAdjust,
  type ThemeMode,
} from '@/store/settings-store';

type LanguageChoice = 'phone' | 'en' | 'ar';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const interfaceLanguage = useSettings((s) => s.interfaceLanguage);
  const setInterfaceLanguage = useSettings((s) => s.setInterfaceLanguage);
  const arabicFontSize = useSettings((s) => s.arabicFontSize);
  const setArabicFontSize = useSettings((s) => s.setArabicFontSize);
  const hijriAdjust = useSettings((s) => s.hijriAdjust);
  const themeMode = useSettings((s) => s.themeMode);
  const setThemeMode = useSettings((s) => s.setThemeMode);
  const setHijriAdjust = useSettings((s) => s.setHijriAdjust);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Section title={t('appearance')}>
        <ChoiceChips<ThemeMode>
          accessibilityLabel={t('appearance')}
          choices={[
            { value: 'system', label: t('themeSystem') },
            { value: 'light', label: t('themeLight') },
            { value: 'dark', label: t('themeDark') },
          ]}
          selected={themeMode}
          onSelect={setThemeMode}
        />
      </Section>

      <Section title={t('translation')}>
        <TranslationPicker />
      </Section>

      <Section title={t('interfaceLanguage')}>
        <ChoiceChips<LanguageChoice>
          accessibilityLabel={t('interfaceLanguage')}
          choices={[
            { value: 'phone', label: t('followPhone') },
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'العربية' },
          ]}
          selected={interfaceLanguage ?? 'phone'}
          onSelect={(v) => setInterfaceLanguage(v === 'phone' ? null : v)}
        />
      </Section>

      <Section title={t('arabicTextSize')}>
        <ChoiceChips<ArabicFontSize>
          accessibilityLabel={t('arabicTextSize')}
          choices={[
            { value: 'small', label: t('sizeSmall') },
            { value: 'medium', label: t('sizeMedium') },
            { value: 'large', label: t('sizeLarge') },
          ]}
          selected={arabicFontSize}
          onSelect={setArabicFontSize}
        />
      </Section>

      <Section title={t('hijriAdjustment')}>
        <HijriDateText style={{ color: colors.text, fontSize: 16, fontWeight: '600' }} />
        <ChoiceChips
          accessibilityLabel={t('hijriAdjustment')}
          choices={HIJRI_ADJUSTMENTS.map((d) => ({
            value: String(d),
            label: t('daysAdjust', { days: d > 0 ? `+${d}` : String(d) }),
          }))}
          selected={String(hijriAdjust)}
          onSelect={(v) => setHijriAdjust(Number(v) as HijriAdjust)}
        />
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t('hijriAdjustmentHint')}</Text>
      </Section>

      <Section title={t('recitations')}>
        <Link href="/recitations" asChild>
          <Pressable accessibilityRole="button" style={styles.linkButton}>
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>
              {t('reciter')} · {t('download')}
            </Text>
          </Pressable>
        </Link>
        <Link href="/bookmarks" asChild>
          <Pressable accessibilityRole="button" style={styles.linkButton}>
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>
              {t('bookmarksAndNotes')}
            </Text>
          </Pressable>
        </Link>
        <Link href="/khatm" asChild>
          <Pressable accessibilityRole="button" style={styles.linkButton}>
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>
              {t('khatm')}
            </Text>
          </Pressable>
        </Link>
        <Link href="/tasbeeh" asChild>
          <Pressable accessibilityRole="button" style={styles.linkButton}>
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>
              {t('tasbeeh')}
            </Text>
          </Pressable>
        </Link>
      </Section>

      <Section title={t('about')}>
        <Text style={{ color: colors.text, lineHeight: 22 }}>{t('aboutText')}</Text>
        <Link href="/credits" asChild>
          <Pressable accessibilityRole="button" style={styles.linkButton}>
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>
              {t('credits')}
            </Text>
          </Pressable>
        </Link>
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <Card title={title}>{children}</Card>;
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 16 },
  section: {
    padding: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  sectionTitle: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  linkButton: { paddingVertical: 4 },
});
