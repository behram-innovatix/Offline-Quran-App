import { DEFAULT_SETTINGS, sanitizeSettings, useSettings } from '@/store/settings-store';

describe('sanitizeSettings', () => {
  it('keeps valid stored values', () => {
    expect(
      sanitizeSettings({
        translation: 'bn',
        interfaceLanguage: 'ar',
        arabicFontSize: 'large',
        lastRead: { surah: 18, ayah: 10 },
      }),
    ).toEqual({
      translation: 'bn',
      interfaceLanguage: 'ar',
      arabicFontSize: 'large',
      lastRead: { surah: 18, ayah: 10 },
    });
  });

  it('drops invalid or unknown values', () => {
    expect(
      sanitizeSettings({
        translation: 'fr',
        interfaceLanguage: 'de',
        arabicFontSize: 'huge',
        lastRead: { surah: 'x', ayah: 1 },
      }),
    ).toEqual({});
  });

  it('handles non-object input', () => {
    expect(sanitizeSettings(null)).toEqual({});
    expect(sanitizeSettings('oops')).toEqual({});
  });
});

describe('useSettings', () => {
  it('starts with the defaults and remembers the last-read position', () => {
    expect(useSettings.getState().translation).toBe(DEFAULT_SETTINGS.translation);
    useSettings.getState().setLastRead({ surah: 36, ayah: 5 });
    expect(useSettings.getState().lastRead).toEqual({ surah: 36, ayah: 5 });
  });

  it('switches the translation, including off', () => {
    useSettings.getState().setTranslation('off');
    expect(useSettings.getState().translation).toBe('off');
    useSettings.getState().setTranslation('hi');
    expect(useSettings.getState().translation).toBe('hi');
  });
});
