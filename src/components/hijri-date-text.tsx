import { useTranslation } from 'react-i18next';
import { Text, type TextStyle } from 'react-native';

import { useSettings } from '@/store/settings-store';
import { formatHijri, toHijri } from '@/utils/hijri';
import { useNow } from '@/utils/use-now';

/** Today's Hijri date (Umm al-Qura when available), with the user's ±days adjustment. */
export function HijriDateText({ style }: { style?: TextStyle }) {
  const { i18n } = useTranslation();
  const adjust = useSettings((s) => s.hijriAdjust);
  const now = useNow(60_000);
  const language = i18n.language === 'ar' ? 'ar' : 'en';
  return <Text style={style}>{formatHijri(toHijri(now, adjust), language)}</Text>;
}
