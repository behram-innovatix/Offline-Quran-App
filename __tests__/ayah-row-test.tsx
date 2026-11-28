import { fireEvent, render, screen } from '@testing-library/react-native';

import { AyahRow } from '@/components/ayah-row';
import type { AyahWithTranslation } from '@/content/types';
import '@/i18n';

// Placeholder strings only: tests never contain Quran or translation text.
const ayah: AyahWithTranslation = {
  id: 8,
  surah: 2,
  ayah: 1,
  textUthmani: 'ARABIC_PLACEHOLDER',
  page: 2,
  juz: 1,
  sajda: null,
  translation: 'TRANSLATION_PLACEHOLDER',
  footnotes: 'FOOTNOTE_PLACEHOLDER',
};

describe('AyahRow', () => {
  it('shows the Arabic text with its ayah number and the translation', async () => {
    await render(<AyahRow ayah={ayah} edition="ur" arabicFontSize={30} />);
    expect(screen.getByText(/ARABIC_PLACEHOLDER/)).toBeOnTheScreen();
    expect(screen.getByText(/١/)).toBeOnTheScreen();
    expect(screen.getByText('TRANSLATION_PLACEHOLDER')).toBeOnTheScreen();
  });

  it('hides footnotes until the toggle is pressed', async () => {
    await render(<AyahRow ayah={ayah} edition="hi" arabicFontSize={30} />);
    expect(screen.queryByText('FOOTNOTE_PLACEHOLDER')).toBeNull();
    await fireEvent.press(screen.getByText('Show footnotes'));
    expect(screen.getByText('FOOTNOTE_PLACEHOLDER')).toBeOnTheScreen();
  });

  it('shows no translation line when translations are off', async () => {
    await render(
      <AyahRow
        ayah={{ ...ayah, translation: null, footnotes: null }}
        edition={null}
        arabicFontSize={30}
      />,
    );
    expect(screen.queryByText('TRANSLATION_PLACEHOLDER')).toBeNull();
    expect(screen.queryByText('Show footnotes')).toBeNull();
  });
});
