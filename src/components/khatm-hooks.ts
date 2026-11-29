import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Surah } from '@/content/types';
import { getKhatm, listKhatms, useKhatmVersion, type Khatm, type KhatmItem } from '@/db/khatm';

/** All khatms; reloads after every change. */
export function useKhatmList(): Khatm[] | null {
  const { t } = useTranslation();
  const version = useKhatmVersion((s) => s.version);
  const [list, setList] = useState<Khatm[] | null>(null);
  const title = t('khatmDefaultTitle');
  useEffect(() => {
    let active = true;
    void listKhatms(title).then((l) => {
      if (active) setList(l);
    });
    return () => {
      active = false;
    };
  }, [version, title]);
  return list;
}

/** One khatm; `undefined` while loading, `null` if it does not exist. */
export function useKhatm(id: number): Khatm | null | undefined {
  const version = useKhatmVersion((s) => s.version);
  const [khatm, setKhatm] = useState<Khatm | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    void getKhatm(id).then((k) => {
      if (active) setKhatm(k);
    });
    return () => {
      active = false;
    };
  }, [id, version]);
  return khatm;
}

/** "Al-Baqara 2:255" / "Al-Ikhlaas 112:1–4" style label for a Quran item. */
export function ayahItemLabel(item: KhatmItem, surahs: readonly Surah[]): string {
  const s = surahs.find((x) => x.number === item.surah);
  if (!s || item.surah === null) return '';
  const from = item.ayahFrom ?? 1;
  const to = item.ayahTo ?? s.ayahCount;
  const range = from === to ? `${from}` : `${from}–${to}`;
  return `${s.nameTransliterated} ${s.number}:${range}`;
}
