import { normalizeArabic } from '@/utils/arabic-normalize';

// Test inputs are built from Unicode code points (generic letters, not Quran text),
// so the expected results are unambiguous.
const ALEF = 'ا';
const ALEF_HAMZA_ABOVE = 'أ';
const ALEF_HAMZA_BELOW = 'إ';
const ALEF_MADDA = 'آ';
const ALEF_WASLA = 'ٱ';
const WAW = 'و';
const WAW_HAMZA = 'ؤ';
const YEH = 'ي';
const YEH_HAMZA = 'ئ';
const ALEF_MAKSURA = 'ى';
const TEH_MARBUTA = 'ة';
const HEH = 'ه';
const BEH = 'ب';
const MEEM = 'م';
const FATHA = 'َ';
const SHADDA = 'ّ';
const SUKUN = 'ْ';
const TANWEEN_FATH = 'ً';
const SUPERSCRIPT_ALEF = 'ٰ';
const SMALL_HIGH_MEEM = 'ۢ';
const TATWEEL = 'ـ';

describe('normalizeArabic', () => {
  it('removes harakat, shadda, sukun and tanween', () => {
    expect(normalizeArabic(BEH + FATHA + MEEM + SHADDA + SUKUN + BEH + TANWEEN_FATH)).toBe(
      BEH + MEEM + BEH,
    );
  });

  it('removes the superscript alef and Quranic annotation marks', () => {
    expect(normalizeArabic(BEH + SUPERSCRIPT_ALEF + MEEM + SMALL_HIGH_MEEM)).toBe(BEH + MEEM);
  });

  it('removes tatweel', () => {
    expect(normalizeArabic(BEH + TATWEEL + TATWEEL + MEEM)).toBe(BEH + MEEM);
  });

  it.each([
    ['hamza above', ALEF_HAMZA_ABOVE],
    ['hamza below', ALEF_HAMZA_BELOW],
    ['madda', ALEF_MADDA],
    ['wasla', ALEF_WASLA],
  ])('unifies alef with %s to a bare alef', (_name, alefForm) => {
    expect(normalizeArabic(alefForm + BEH)).toBe(ALEF + BEH);
  });

  it('unifies waw with hamza to waw', () => {
    expect(normalizeArabic(BEH + WAW_HAMZA)).toBe(BEH + WAW);
  });

  it('unifies yeh with hamza and alef maksura to yeh', () => {
    expect(normalizeArabic(BEH + YEH_HAMZA)).toBe(BEH + YEH);
    expect(normalizeArabic(BEH + ALEF_MAKSURA)).toBe(BEH + YEH);
  });

  it('unifies teh marbuta to heh', () => {
    expect(normalizeArabic(BEH + TEH_MARBUTA)).toBe(BEH + HEH);
  });

  it('collapses whitespace and trims', () => {
    expect(normalizeArabic(`  ${BEH}\n\t ${MEEM}  `)).toBe(`${BEH} ${MEEM}`);
  });

  it('makes a query with diacritics match the plain form', () => {
    const withMarks = ALEF_HAMZA_BELOW + FATHA + BEH + SHADDA;
    const plain = ALEF + BEH;
    expect(normalizeArabic(withMarks)).toBe(normalizeArabic(plain));
  });

  it('leaves Latin text unchanged', () => {
    expect(normalizeArabic('Al-Fatiha 1')).toBe('Al-Fatiha 1');
  });
});
