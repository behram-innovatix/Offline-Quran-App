import { useTranslation } from 'react-i18next';

import { TRANSLATION_CHOICES, TRANSLATION_NATIVE_NAME } from '@/content/translations';
import type { TranslationChoice } from '@/content/types';
import { useSettings } from '@/store/settings-store';

import { ChoiceChips } from './choice-chips';

/** Urdu / Hindi / Bengali / Off switch for the translation line. */
export function TranslationPicker() {
  const { t } = useTranslation();
  const translation = useSettings((s) => s.translation);
  const setTranslation = useSettings((s) => s.setTranslation);

  const choices = TRANSLATION_CHOICES.map((value: TranslationChoice) => ({
    value,
    label: value === 'off' ? t('translationOff') : TRANSLATION_NATIVE_NAME[value],
  }));

  return (
    <ChoiceChips
      choices={choices}
      selected={translation}
      onSelect={setTranslation}
      accessibilityLabel={t('translation')}
    />
  );
}
