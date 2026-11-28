import { RECITERS, formatBytes, getReciter, surahFileFor } from '@/audio/manifest';

describe('audio manifest', () => {
  it('lists the two KFGQPC reciters with all 114 surahs each', () => {
    expect(RECITERS.map((r) => r.id).sort()).toEqual(['ayyub', 'hudhaifi']);
    for (const r of RECITERS) {
      expect(Object.keys(r.files)).toHaveLength(114);
      for (const f of Object.values(r.files)) {
        expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
        expect(f.bytes).toBeGreaterThan(0);
      }
    }
  });

  it('builds HTTPS URLs with zero-padded surah numbers', () => {
    const r = getReciter('hudhaifi')!;
    const f = surahFileFor(r, 7)!;
    expect(f.url.startsWith('https://')).toBe(true);
    expect(f.url.endsWith('/007.mp3')).toBe(true);
    expect(f.fileName).toBe('007.mp3');
    expect(f.sha256).toBe(r.files['7']!.sha256);
  });

  it('returns null for surahs outside 1..114', () => {
    const r = getReciter('ayyub')!;
    expect(surahFileFor(r, 0)).toBeNull();
    expect(surahFileFor(r, 115)).toBeNull();
  });
});

describe('formatBytes', () => {
  it('uses KB, MB and GB', () => {
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(1.5 * 1024 * 1024 * 1024)).toBe('1.5 GB');
  });
});
