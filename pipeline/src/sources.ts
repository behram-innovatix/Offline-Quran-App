/**
 * Every external content source the app bundles.
 *
 * RULE: Quran and translation text only ever comes from these downloads.
 * Nothing is typed, generated or "fixed" by hand. Versions are pinned: if an
 * upstream version changes, the pipeline stops so a human can review it.
 */

export interface License {
  name: string;
  url: string;
  /** What the app must do to comply (shown on the Credits screen). */
  terms: string;
}

export interface FileSource {
  kind: 'file';
  id: string;
  title: string;
  publisher: string;
  /** Public homepage shown on the Credits screen (the download URL may not be a web page). */
  homepage: string;
  url: string;
  /** Local file name inside pipeline/sources/<id>/ */
  fileName: string;
  version: string;
  license: License;
  /** Page that documents the license, saved next to the download for the record. */
  licensePageUrl: string;
}

export interface QuranEncTranslationSource {
  kind: 'quranenc-translation';
  id: string;
  /** QuranEnc translation key, e.g. urdu_junagarhi */
  key: string;
  language: 'en' | 'ur' | 'hi' | 'bn';
  title: string;
  translator: string;
  /** Pinned version; the fetch stops if QuranEnc reports a different one. */
  version: string;
  license: License;
  licensePageUrl: string;
}

export type Source = FileSource | QuranEncTranslationSource;

const QURANENC_LICENSE: License = {
  name: 'QuranEnc.com terms of use',
  url: 'https://quranenc.com/en/home',
  terms:
    'No changes to the text; keep footnotes; credit QuranEnc.com as the source; show the version number; update to the latest version issued by QuranEnc.com; no inappropriate advertisements.',
};

const TANZIL_LICENSE: License = {
  name: 'Creative Commons Attribution 3.0 (Tanzil Quran text license)',
  url: 'https://tanzil.net/docs/text_license',
  terms:
    'Verbatim copying only (no changes to the text); credit Tanzil Project with a link to https://tanzil.net; keep the license header with the text.',
};

const GEONAMES_LICENSE: License = {
  name: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
  url: 'https://creativecommons.org/licenses/by/4.0/',
  terms:
    'Credit GeoNames (geonames.org). The city list is trimmed (names, country, coordinates, population) for the manual location picker.',
};

export const SOURCES: readonly Source[] = [
  {
    kind: 'file',
    id: 'kfgqpc-hafs',
    title: 'KFGQPC Uthmanic Hafs text v20 with the KFGQPC Uthmanic Script Hafs font',
    publisher: 'King Fahd Glorious Quran Printing Complex (KFGQPC), distributed by QuranEnc.com',
    url: 'https://quranenc.com/downloads/assets/Hafs_20.zip',
    homepage: 'https://quranenc.com',
    fileName: 'Hafs_20.zip',
    version: '20',
    license: {
      name: 'KFGQPC font and text license (free use, unchanged), via QuranEnc.com',
      url: 'https://quranenc.com/llms.txt',
      terms:
        'Ship the text and font unchanged; credit King Fahd Glorious Quran Printing Complex and QuranEnc.com.',
    },
    licensePageUrl: 'https://quranenc.com/llms.txt',
  },
  {
    kind: 'file',
    id: 'tanzil-simple-clean',
    title: 'Tanzil Quran text, Simple Clean (search text)',
    publisher: 'Tanzil Project',
    url: 'https://tanzil.net/pub/download/index.php?quranType=simple-clean&outType=txt-2&agree=true',
    homepage: 'https://tanzil.net',
    fileName: 'quran-simple-clean.txt',
    version: '1.1',
    license: TANZIL_LICENSE,
    licensePageUrl: 'https://tanzil.net/docs/text_license',
  },
  {
    kind: 'file',
    id: 'tanzil-metadata',
    title: 'Tanzil Quran metadata (suras, juz, hizb, manzil, ruku, pages, sajdas)',
    publisher: 'Tanzil Project',
    url: 'https://tanzil.net/res/text/metadata/quran-data.xml',
    homepage: 'https://tanzil.net/docs/quran_metadata',
    fileName: 'quran-data.xml',
    version: '1.0',
    license: TANZIL_LICENSE,
    licensePageUrl: 'https://tanzil.net/docs/quran_metadata',
  },
  {
    kind: 'file',
    id: 'geonames-cities15000',
    title: 'GeoNames cities with a population over 15,000 (cities15000)',
    publisher: 'GeoNames (geonames.org)',
    url: 'https://download.geonames.org/export/dump/cities15000.zip',
    homepage: 'https://www.geonames.org',
    fileName: 'cities15000.zip',
    version: 'daily export (snapshot pinned by checksum)',
    license: GEONAMES_LICENSE,
    licensePageUrl: 'https://download.geonames.org/export/dump/readme.txt',
  },
  {
    kind: 'file',
    id: 'geonames-countryinfo',
    title: 'GeoNames country information (countryInfo.txt)',
    publisher: 'GeoNames (geonames.org)',
    url: 'https://download.geonames.org/export/dump/countryInfo.txt',
    homepage: 'https://www.geonames.org',
    fileName: 'countryInfo.txt',
    version: 'daily export (snapshot pinned by checksum)',
    license: GEONAMES_LICENSE,
    licensePageUrl: 'https://download.geonames.org/export/dump/readme.txt',
  },
  {
    kind: 'quranenc-translation',
    id: 'quranenc-english-saheeh',
    key: 'english_saheeh',
    language: 'en',
    title: 'English Translation - Noor International Center (Saheeh International)',
    translator: 'Saheeh International, Noor International Center',
    version: '1.1.2',
    license: QURANENC_LICENSE,
    licensePageUrl: 'https://quranenc.com/en/browse/english_saheeh',
  },
  {
    kind: 'quranenc-translation',
    id: 'quranenc-urdu-junagarhi',
    key: 'urdu_junagarhi',
    language: 'ur',
    title: 'Urdu Translation - Muhammad Junagarhi',
    translator: 'Muhammad Ibrahim Junagarhi',
    version: '1.1.3',
    license: QURANENC_LICENSE,
    licensePageUrl: 'https://quranenc.com/en/browse/urdu_junagarhi',
  },
  {
    kind: 'quranenc-translation',
    id: 'quranenc-hindi-omari',
    key: 'hindi_omari',
    language: 'hi',
    title: 'Hindi Translation - Azizul Haq Al-Omari',
    translator: 'Azizul Haq Al-Omari',
    version: '1.1.5',
    license: QURANENC_LICENSE,
    licensePageUrl: 'https://quranenc.com/en/browse/hindi_omari',
  },
  {
    kind: 'quranenc-translation',
    id: 'quranenc-bengali-rwwad',
    key: 'bengali_rwwad',
    language: 'bn',
    title: 'Bengali Translation - Rowwad Translation Center',
    translator: 'Rowwad Translation Center',
    version: '1.1.4',
    license: QURANENC_LICENSE,
    licensePageUrl: 'https://quranenc.com/en/browse/bengali_rwwad',
  },
];
