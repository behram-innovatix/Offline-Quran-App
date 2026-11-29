# quran-offline — Project Brief

The user is new to React Native. Explain every step before doing it: what will run, which technology it uses, and why. Keep explanations short and plain. **Pause and ask before installing anything globally, creating accounts, or doing anything that needs the user's login.** Do not stop for confirmation between ordinary implementation steps (see the decisions log).

## Project layout

- Project root = Expo app root = git repo root: `C:\Users\behram.khattak\Desktop\Work\quran-app-offline` (this folder). There is no `quran-offline/` subfolder.
- Screens: `src/app/`. Other code: `src/db`, `src/audio`, `src/prayer`, `src/content`, `src/components`, `src/i18n`, `src/store`, `src/utils`.
- The content pipeline lives in `pipeline/`.
- The npm package name is still `quran-offline` (package.json, app.json slug).

## Product

A free, ad-free, fully offline Quran app for Android, published on Google Play. iOS comes later from the same code, so avoid Android-only libraries.

- Free forever: no paid features, no in-app purchases, no ads, no analytics, no tracking, no accounts, no login, no cloud. All user data stays on the phone.
- Fully offline after install. The internet is used ONLY to download Arabic recitation audio. When the user tries to download without a connection, the app shows exactly: "Downloading this recitation needs an internet connection. Connect to Wi-Fi or mobile data and try again."
- Arabic is the main language: the Quran is always shown in Arabic (Uthmani script). A translation line can be shown underneath, switched between Urdu, Hindi and Bengali, or hidden.
- Translations are text only and never recited. Audio is the Arabic recitation only.
- Interface languages: Arabic and English, right-to-left aware.

## Content sources (all free to use, with attribution)

- **Arabic text and font:** King Fahd Complex (KFGQPC) Uthmanic Hafs text v20 with its matching KFGQPC Uthmanic Script Hafs font (QuranEnc provides the package). Ship both unchanged.
- **Arabic search text:** Tanzil "simple-clean" text (CC BY 3.0; credit and link to tanzil.net; no changes).
- **Translations** (bundled; the official KFGQPC editions from QuranEnc.com via its API `https://quranenc.com/api/v1/translation/sura/{key}/{sura}`):
  - Urdu: Muhammad Ibrahim Junagarhi (key `urdu_junagarhi`), with footnotes
  - Hindi: Azizul Haq Al-Omari (key `hindi_omari`)
  - English: Saheeh International, Noor International Center (key `english_saheeh`, v1.1.2), added 2026-11-28 at the user's request; default translation for new installs.
  - Bengali: Rowwad Translation Center (key `bengali_rwwad`, v1.1.4). _Changed from Abu Bakr Zakaria (`bengali_zakaria`): QuranEnc dropped it from the developer API and it has no downloadable, versioned edition (see decisions log)._
  - QuranEnc terms: no edits, keep footnotes, credit the source and show the version number.
- **Recitations:** KFGQPC recordings, Hafs, one file per surah: **Ali Al-Hudhaifi and Muhammad Ayyub only** (decided 2026-11-28). The official KFGQPC audio hosts are offline (the qurancomplex.gov.sa audio section says "coming soon"). Files come from the mp3quran.net mirrors that carry the ID3 tag "Reserved For KFGQPC": `cdn.mp3quran.net/audio/ali-hudhaifi/r1/NNN.mp3` and `.../muhammad-ayyub/r2/NNN.mp3`. License: KFGQPC's free-use statement for apps (archived 2025 at web.archive.org/web/20250730/https://qurancomplex.gov.sa/en/sounds/). **Basfar was dropped**: there is no official source, no KFGQPC-traceable copy and no license. Re-add if KFGQPC restores its audio. Ayah start/end timings will be generated in-house with forced alignment later.
- **Prayer times and Qibla:** the `adhan` npm library (MIT), calculated on the device. Manual city choice from a trimmed GeoNames cities15000 list (CC BY 4.0) when GPS is denied.
- **Quran metadata** (surahs, juz, hizb, manzil, ruku, pages, sajdas): Tanzil `quran-data.xml` (https://tanzil.net/res/text/metadata/quran-data.xml, CC BY 3.0). _Changed from QUL by Tarteel, whose downloads need a signed-in account._
- **Where the KFGQPC package comes from:** `https://quranenc.com/downloads/assets/Hafs_20.zip` contains `Hafs_20.ttf`, `Hafs_20.woff2` and `Quran_text.csv` (id, sura, aya, uthmani; 6236 ayahs). This is documented in https://quranenc.com/llms.txt.
- **Translation downloads:** QuranEnc's `translations/list` API gives each key's `version` and `database_uncompressed_url`/`xml_url`. Prefer the bulk file over 114 per-surah calls.

## ⚠️ CRITICAL RULE

**Never type, generate or "fix" any Quran text or translation text from memory.** All Quran and translation text must come from the downloaded source files through a script, and be verified by checksum. If a source cannot be downloaded, STOP and tell the user; do not substitute anything.

## Tech stack (decided)

- Expo (latest stable SDK) + TypeScript (strict mode) + Expo Router, with expo-dev-client (development builds).
- expo-sqlite with FTS5 full-text search: Quran text, translations, bookmarks, notes, search.
- react-native-mmkv v4 (+ react-native-nitro-modules): settings and last-read position. The API is `createMMKV()` (not `new MMKV()`), and it mocks itself automatically under Jest.
- zustand: app state.
- @shopify/flash-list v2: long ayah lists (no `estimatedItemSize` in v2).
- **expo-audio**: audio (background play, lock-screen controls via `setActiveForLockScreen`, playlists, speed). _Replaced react-native-track-player: v5 is commercially licensed and v4 is stale._
- expo-file-system: resumable downloads into app-private storage (`File.createDownloadTask`), checksum-verified.
- expo-location: GPS and true heading for Qibla.
- **expo-notifications**: exact-time adhan notifications (`delivery: 'alarmClock'`, `SCHEDULE_EXACT_ALARM` asked for at runtime with an explanation). _Replaced @notifee/react-native, which is archived and unmaintained._
- adhan: prayer times and Qibla.
- i18next + react-i18next: interface text.
- expo-font: KFGQPC font.
- Quality: ESLint (`npx expo lint`), Prettier, Jest with jest-expo and @testing-library/react-native.
- Builds: EAS Build (Android first).
- Content pipeline: Node.js + TypeScript scripts in a separate `/pipeline` folder that download sources, verify them, and build the bundled SQLite database.
- Install every Expo-related package with `npx expo install` so versions match the SDK.

## Code quality and security standards

- TypeScript strict; no `any` unless justified in a comment.
- ESLint + Prettier clean before every commit; npm scripts: `lint`, `format`, `typecheck`, `test`.
- Folder structure: `app/` (screens), `src/db`, `src/audio`, `src/prayer`, `src/content`, `src/components`, `src/i18n`, `src/store`, `src/utils`, `pipeline/`.
- Small, typed functions; unit tests for prayer-time calculation, Qibla bearing, search normalization (Arabic diacritics, alef/hamza forms) and ayah lookup.
- Android permissions: request only what is needed (location, notifications, exact alarms, foreground media service, internet for downloads); block all others via `android.blockedPermissions` in app.json. Ask for location only when the user opens prayer times or Qibla.
- HTTPS only; never allow cleartext traffic.
- Verify every downloaded file against its checksum before using it.
- No secrets or API keys in the code.
- Enable R8/ProGuard for release builds via expo-build-properties.
- Commit package-lock.json; run `npm audit` and report findings.
- Use git from the start, with small, clearly described commits.

## Session 1 plan (step by step, confirm between steps)

1. Check environment (node -v, npm -v, git --version).
2. Create the Expo project `quran-offline` with TypeScript and Expo Router; initialize git; explain the generated files.
3. Set up ESLint, Prettier, strict TypeScript, Jest, and the npm scripts; make sure lint, typecheck and test pass.
4. Create the folder structure with short README notes in each folder.
5. Install the libraries and configure app.json (app name, Android package name, permissions, blocked permissions, expo-build-properties).
6. Build the content pipeline in /pipeline: download the KFGQPC Hafs text and font, Tanzil simple-clean text, the three translations and QUL metadata; save license info and versions; verify checksums; produce the bundled SQLite database. Stop and ask if any source fails.
7. First screens: surah list, surah reader (Arabic with KFGQPC font, translation line with Urdu/Hindi/Bengali/off switch), basic settings. Remember last-read position.
8. Credits screen naming every source, translator, version and license.
9. Run lint, typecheck and tests; summarize what was built and what comes next (audio, prayer times, Qibla, downloads).
10. Guide the user to run the app on their Android phone: (a) quick preview if possible; (b) EAS development build (eas-cli, eas login, eas build:configure, eas build --profile development --platform android), install the APK, then `npx expo start`; (c) preview build (`eas build --profile preview --platform android`) to test fully offline in airplane mode.

## Progress

- [x] Step 1: environment checked (2026-11-28). Now Node v24.22.3 LTS, npm 11.19.1, git 2.51.1.
- [x] Step 2: Expo project created (2026-11-28) with `create-expo-app@latest` default template: Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (strict already on), Expo Router. The template made the git repo with an "Initial commit" (later moved up to the project root). It includes `AGENTS.md` (Expo's own AI guidance: always check the SDK 58 docs, never trust memory for Expo APIs).
- [x] Step 3: quality tooling (2026-11-28).
  - ESLint flat config (`eslint.config.js`): `eslint-config-expo` + `eslint-plugin-prettier/recommended`, with `no-explicit-any` set to error.
  - Prettier: `.prettierrc` (single quotes, width 100, LF) and `.prettierignore`, which excludes the downloaded sources and generated content so they are never reformatted.
  - `.gitattributes` forces LF (the user's git has `core.autocrlf=true`).
  - tsconfig: strict + `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`; `types: ["jest"]` (TS 6 no longer auto-loads `@types`); `pipeline/` is excluded (it gets its own tsconfig).
  - Jest 30 + jest-expo 58 + @testing-library/react-native 14. Tests live in `__tests__/*-test.tsx`. Never put tests in `src/app/`, because every file there becomes a route.
  - npm scripts: `lint`, `format`, `format:check`, `typecheck`, `test`, `test:watch`, `check` (lint + typecheck + test).
  - Windows gotcha: in PowerShell, `npx expo install X "--" --dev` lost `--dev`, so devDependencies were moved with `npm install --save-dev`. Use `npm install --save-dev <pkg>@<version expo chose>` for dev tools.
  - `@parcel/watcher` install script is not approved under npm 11 `allowScripts`; it uses prebuilt binaries, so it is left unapproved.
- [x] Step 4: folder structure created, with a README in each of `src/{db,audio,prayer,content,components,i18n,store,utils}` and `pipeline/` (2026-11-28).
- [x] Step 5: libraries installed and app.json configured (2026-11-28).
  - App name "The Noble Quran"; package/bundle ID `com.innovatixsystems.quranoffline` (**permanent once uploaded to Play**); platforms android + ios (no web).
  - Allowed: coarse/fine location, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED, FOREGROUND_SERVICE(+_MEDIA_PLAYBACK), WAKE_LOCK, INTERNET, ACCESS_NETWORK_STATE. The libraries also add MODIFY_AUDIO_SETTINGS and VIBRATE.
  - Blocked: RECORD_AUDIO, background location, storage/media, camera, contacts, phone state, USE_EXACT_ALARM, AD_ID, and others. This was verified in the prebuild manifest.
  - Release: cleartext off, R8 minify + shrinkResources on, allowBackup false. Debug/dev builds allow cleartext only for the Metro dev server.
  - The KFGQPC font is embedded at build time with the expo-font plugin (font family `Hafs_20`). Push notifications are disabled (no Firebase).
  - `npx expo-doctor`: 20/20 checks pass. expo-asset was added because expo-audio needs it.
  - Never leave `android/` or `ios/` behind: run prebuild only to inspect, then delete. EAS generates them in the cloud.
  - `react-native-web` and `react-dom` are still installed from the template (unused). They can be removed later.
- [x] Step 6: content pipeline (2026-11-28).
  - `npm run pipeline:fetch` downloads all sources over HTTPS into `pipeline/sources/` (gitignored), saves license pages and `source.json`, and verifies SHA-256 against `pipeline/sources.lock.json` (committed). `-- --lock` re-records the checksums, but only after a human has reviewed the upstream change. QuranEnc versions are pinned in `pipeline/src/sources.ts`.
  - `npm run pipeline:build` re-verifies the checksums, cross-checks that 114 surahs and 6236 ayahs line up across all 6 sources, and writes `assets/content/quran.db` (~24 MB, committed), `assets/fonts/Hafs_20.ttf` (unchanged) and `assets/content/manifest.json`. It reads every stored text back and compares it with the source.
  - DB tables: `meta`, `sources` (license, terms, Tanzil notice verbatim, sha256), `surahs`, `ayahs` (text_uthmani = KFGQPC, text_simple = Tanzil, page/juz/hizb_quarter/manzil/ruku/sajda), `translation_editions` (id = `ur`/`hi`/`bn`), `translations` (text + footnotes), `ayahs_search` (FTS5 over `normalizeArabic(text_simple)`, rowid = ayah id).
  - All three translations have footnotes (ur 4813, hi 2036, bn 1219 ayahs).
  - Search normalization lives in `src/utils/arabic-normalize.ts` and is shared by the app and the pipeline (tested).
- [x] Step 7: first screens (2026-11-28).
  - `src/app/_layout.tsx`: `SQLiteProvider` copies the bundled DB under a checksum-based name (`CONTENT_DB_NAME` in `src/db/content-db.ts`), so new content replaces the old copy. It also applies the interface language and the RTL/LTR `direction` on the root View.
  - `src/app/index.tsx`: surah list (FlashList) plus a "Continue reading" card.
  - `src/app/surah/[number].tsx`: reader. KFGQPC text in font `Hafs_20`; the ayah number marker (Arabic-Indic digits from the ayah column, since the source text has no numbers) is rendered separately. Translation line with footnotes on tap (`useRecyclingState`); the translation picker is in the header. Last-read = first ≥50%-visible ayah, and `?ayah=` reopens there.
  - `src/app/settings.tsx`: translation, interface language (phone/English/Arabic), Arabic text size, link to Credits.
  - State: `src/store/settings-store.ts` (zustand + MMKV persist, sanitized on load). i18n: `src/i18n` (en/ar, `createInstance`).
  - Jest: `jest.config.js` adds `@shopify/flash-list` and `nitro-core` to transformIgnorePatterns. `jest.setup.ts` mocks react-native-mmkv in memory, because its Nitro native module can't load in Jest.
  - `npx expo export --platform android` bundles successfully (3.3 MB JS + 26 MB DB asset).
  - Not yet done: no Bismillah header (it must come from a source file; KFGQPC fonts/glyphs to be checked) and no mushaf page view.
- [x] Step 9 (2026-11-28): lint, typecheck (app + pipeline) and 41 tests pass. `npm audit`: 22 moderate, 0 high/critical, from 2 root advisories, `minimatch` (GHSA-g3hv-75wg-m249) and `glob` (AbortSignal bypass). Both are in dev/build tooling (jest, @expo/fingerprint) and do not run in the app on the phone. `npm audit fix --force` would downgrade Expo to SDK 52, so **do not run it**. Re-check after Expo/Jest updates.
- [ ] Step 10: `eas.json` is prepared (development = dev-client APK, preview = internal APK, production = AAB). The user still needs to: `npx eas-cli@latest login` (their Expo account), `npx eas-cli@latest init` (links the project and adds `extra.eas.projectId` to app.json), then the builds. Expo Go cannot run this app because react-native-mmkv/Nitro are not in Expo Go, so a development build is required.
- [x] Step 8: Credits screen (`src/app/credits.tsx`). Built from the DB `sources` table: title, publisher/translator, version, license, terms, the Tanzil notice verbatim, and a homepage link (tanzil.net, quranenc.com). Also lists the open-source software.

## Session 2: full feature set (2026-11-28)

All of these use native modules that were already in the user's development build, so **no rebuild is needed**: reload via `npx expo start`. Verified: lint, typecheck, 72 tests in 8 suites, `expo export --platform android`, expo-doctor 20/20.

- **Navigation:** `src/app/(tabs)/` (expo-router `js-tabs`; the plain `Tabs` export is deprecated) has Home `index`, `quran`, `prayer`, `qibla`, `settings`. Stack screens: `surah/[number]`, `search`, `bookmarks`, `location`, `recitations`, `credits`. Icons: `src/components/icon.tsx` (expo-symbols, Material on Android, SF on iOS, names type-checked). Never export helpers from route files; `openSurah` lives in `src/content/navigation.ts`.
- **Home:** next prayer + countdown, continue reading, ayah of the day (`ayahOfTheDayId`, deterministic per date), shortcuts.
- **Prayer:** `src/prayer/prayer-times.ts` (adhan; method + Asr madhab; region-based defaults, e.g. PK/IN/BD = Karachi + Hanafi). Store: `src/store/prayer-store.ts` (MMKV). Location: GPS via `src/prayer/location.ts`, asked for only on "Use my location", or a city from the DB `cities` table (`src/db/cities.ts`, Latin prefix search + Arabic-name search).
- **Adhan:** `src/prayer/adhan-notifications.ts` + `use-adhan-scheduler.ts` (root layout). Schedules 7 days ahead and reschedules on every app start and settings change. Channel `adhan`. DATE triggers are exact when SCHEDULE_EXACT_ALARM is granted; the Prayer tab offers "Allow exact alarms". Uses the default notification sound (a custom adhan sound would need a bundled file + rebuild).
- **Qibla:** `src/prayer/qibla.ts` (adhan Qibla, cross-checked in tests against an independent great-circle formula). `(tabs)/qibla.tsx` watches heading only while focused, asks for permission via "Start compass", and shows a calibration hint.
- **Search:** `src/db/search.ts`. Arabic → FTS5 (`buildArabicFtsQuery`: normalized, quoted, prefix). Other text → LIKE in the selected translation. Limit 100.
- **Bookmarks/notes:** `src/db/user-db.ts`, a separate `user.db` with `PRAGMA user_version` migrations, mirrored in a zustand store. Long-press an ayah → `ayah-actions-sheet.tsx`.
- **Basmala header:** the KFGQPC text of ayah id 1 (1:1 is the basmala in Hafs), shown above every surah except 1 and 9 (`showsBasmalaHeader`). Read from the DB, never typed.
- **Audio:** `npm run pipeline:audio` hashes all 228 files (Hudhaifi 824 MB, Ayyub 1.17 GB) and checks each for the KFGQPC ID3 tag → `assets/content/audio-manifest.json` (SHA-256 + bytes). App side: `src/audio/downloads.ts` (expo-file-system `File.createDownloadTask` → `.part` → `file.digest('SHA-256')` must match → move to `Documents/recitations/<reciter>/NNN.mp3`; pause/resume persisted in MMKV; expo-network offline check → exact offline message). `src/audio/player.ts`: one expo-audio player, background + lock screen, rate 0.75–1.5. UI: `audio-bar.tsx` in the reader, `recitations.tsx`.
- **Pipeline:** `fetch` reuses local copies that match the lock (GeoNames is regenerated daily); `--refresh` forces new downloads. New sources: `geonames-cities15000`, `geonames-countryinfo` (CC BY 4.0), giving 34,251 cities in `quran.db` (now 27.9 MB).

## Session 3 (2026-11-28)

- **Adhan notification fix:** a channel `sound` means a custom sound _file name_. `'default'` caused "custom sound default not found". Now there is no `sound` key on the channel and `sound: true` on the content. Android freezes a channel's sound, so the channel is now `adhan-v2` and the old `adhan` channel is deleted.
- **Hijri date:** `src/utils/hijri.ts` uses Intl Umm al-Qura when the engine supports it, otherwise the tabular algorithm. The ±2-day setting `hijriAdjust` is in Settings. Shown on Home, the Prayer "Today" card and Settings. Tested (round trip, and within 2 days of Node's Umm al-Qura).
- **Icon/splash:** an original design (gold 8-point star + open book on #0E4D3F, no text) generated by `npm run pipeline:icons` (sharp, dev dependency). It produces icon, adaptive foreground/background/monochrome, splash and a white notification icon. `ios.icon` is now the PNG and the Expo `expo.icon` folder was removed. **These are native assets, so they need a new EAS development build to appear.**
- **Audio decision (user):** the default reciter's popular surahs ship **inside the app**: Hudhaifi 1, 18, 36, 55, 56, 67 and 78–114 (43 surahs, 66 MB) in `assets/audio/hudhaifi/` via `npm run pipeline:bundle-audio`, verified against audio-manifest.json. This generates `src/audio/bundled-audio.ts`. Every other surah **streams on tap** and saves and verifies itself in the background (`src/audio/player.ts`: bundled → saved → stream). Offline + not saved shows the exact offline message. The Recitations screen has Download all / Delete downloads. The full Hudhaifi set (824 MB) is too big for Play's 200 MB base app without Play Asset Delivery.
- **Word-by-word highlighting:** no word timings exist for these recordings. mp3quran's ayah timings were audited: Hudhaifi's are zero-indexed and miss the last ayah, and Ayyub's belong to a different recording (r1). So we generate our own with forced alignment in `pipeline/align/` (see its README: project-local venv, torch CPU, MMS_FA, uroman). `ctc-forced-aligner` can't be used (needs a C++ compiler). Output `assets/content/timings/<reciter>.json` → `recitation_timings` table (only rows whose audio SHA-256 matches the manifest). App: `src/audio/timings.ts` (binary search, `useHighlight` store); the player updates it every 100 ms; `HighlightedText` splits the unchanged text at char offsets; the reader follows the recited ayah; basmala = ayah 0.
- Alignment runtime: about 7.5 min for surah 8 on this CPU, several hours per reciter. Re-run `npm run pipeline:build` and commit as more surahs finish.

## Session 4 (2026-11-28)

The user asked not to be asked for permission: implement directly.

- **Full default audio built in (user requirement: the app is fully offline and every surah must just play).** `plugins/with-recitation-assets.js` puts all 114 Hudhaifi surahs into the native Android app at prebuild (local copies or HTTPS download, each SHA-256 verified; cached in `.recitation-cache/`, gitignored, so no audio in git or the EAS upload). APK builds (development/preview) → `android/app/src/main/assets/recitations/hudhaifi/`. Production AAB (`RECITATION_DELIVERY=asset-pack`, set in eas.json) → **install-time asset packs** `recitations_1` (1–22, 449 MB) and `recitations_2` (23–114, 376 MB), because Play's base app limit is 200 MB. The app plays `asset:///recitations/hudhaifi/NNN.mp3` (expo-audio uses Media3 DefaultDataSource). If the asset can't load in 4 s (an older build), it falls back to streaming. The 43 Metro-bundled MP3s and `pipeline:bundle-audio` were removed. **Needs a new EAS build.** The dev APK is ~0.9 GB. iOS needs its own solution later (bundledAudioUri returns null on iOS).
- **Highlighting:** root cause 1 = torchaudio `forced_align` crashes (access violation, 32-bit indexing) on tables over ~2.1e9 cells, which silently killed the Hudhaifi run at Al-Kahf. `MAX_TABLE_BYTES` is now 1.5e9 and longer surahs are chunked. Root cause 2 = a faint colour-only highlight. Now the word gets a gold background (`highlight`) and the ayah a tint (`recitingAyah`). `__tests__/player-highlight-test.ts` covers the playSurah → status → highlight chain.
- **Floating player:** `src/components/mini-player.tsx`. It floats in the reader (list has a 110 px bottom pad) and sits above the tab bar (custom `tabBar` with `BottomTabBar`).
- **Reading history:** `readingHistory` in the settings store (one entry per surah, latest ayah, max 30, `pushHistory`). Shown in `reading-history.tsx` on Home (list) and the Quran tab (row).
- **Learn tab** (`(tabs)/learn.tsx`): `learn/facts` (interactive numbers, all from the DB via `src/db/learn.ts`, plus Meccan/Medinan bar, longest/shortest, juz explorer, sajdas, revelation-order toggle); `learn/history` (expandable timeline, `src/content/learn/history.ts`, en/ar, historical background only, no Quran text); `learn/quiz` (`src/content/learn/quiz.ts`: 10 questions, data-generated + history, best score in MMKV). The pipeline now stores `meta.uthmani_word_count` (77,430).
- **Theme (updated at the user's request):** the falah.io palette (Tailwind v4 amber/emerald/rose/zinc, OKLCH converted exactly to hex in `src/components/palette.ts`). Light: amber-50 background, white cards, zinc text, emerald-700 accent, amber-200 word highlight. Dark: zinc-950/900, emerald-400 accent, amber-800 highlight. `danger` = rose-800/rose-400 for errors. Contrast is WCAG AA for all text pairs. Icon/splash: emerald-900 + amber-400.

## Session 5: modern UI (2026-11-28)

- Header: app icon (`AppLogo`) instead of the app name on Home; `HeaderActions` (search/bookmarks + `ThemeToggle`) on every tab, in `src/components/header.tsx`. The theme toggle cycles Auto → Light → Dark (`themeMode` in the settings store) and is applied app-wide with `Appearance.setColorScheme` ('unspecified' = follow the phone). Also in Settings → Appearance.
- Motion: Reanimated 4 (already in the dev build). `PressableScale` (spring shrink; use `sv.set()/get()`, because the React Compiler lint rejects `.value =`); `Card` is raised (`raised(shadow)`) with a staggered `FadeInDown` entrance (`index` prop); tab bar lifted; stack `slide_from_right`.
- Home: greeting + Hijri/Gregorian pills, half-width Next prayer / Continue tiles, `QuickActions` (content-sized pills), `DailyQuestion` (one seeded question per day, answer saved in MMKV), ayah of the day, recently read chips.
- Quran list rows are raised rounded cards. Settings sections use `Card`.
- If `expo lint` reports a stale parse error, delete `.expo/cache/eslint`.

## Session 6 (2026-11-28)

- **English translation** added through the pipeline (`english_saheeh` v1.1.2, 1,613 footnotes; aligned and locked like the others). `TRANSLATION_IDS` = en, ur, hi, bn.
- **Search follows the typed script** (`detectScript` / `translationEditionsFor` in `src/db/search.ts`): Latin → English translation; Arabic → FTS on the Quran text + Urdu translation; Devanagari → Hindi; Bengali → Bengali. Matches in translations are highlighted (`splitMatches`).
- **Ayah action row:** a reference chip plus note and bookmark buttons on every ayah. A bookmarked ayah shows a filled accent button and a 4 px accent left stripe. Long-press still opens the sheet.
- **Layout:** page padding is 12. Horizontal scrollers on Home bleed edge to edge (`bleed` margin −12, rows padded 12) so pills are not clipped. Home order: quick actions → greeting → prayer/continue tiles → recently read → today's question → ayah of the day. Tile text shrinks to fit on one line.
- **Jest:** `jest.setup.ts` has a small Reanimated stand-in (the official mocks crash on `setCSSEventHandler`). Extend it if more Reanimated APIs are used.

## Session 7 (2026-11-29)

- **Footer fix:** Android draws edge to edge, and the fixed 64 px tab bar hid behind the system nav bar. `useBottomPad(extra)` (`src/components/safe-area.ts`, safe-area insets) is now used by the tab bar (height 64 + inset), the floating player, the ayah sheet, the reader list and every stack screen's scroll padding. **Any new screen must add `useBottomPad` to its bottom padding.**
- **Tasbeeh** (`src/app/tasbeeh.tsx`, `src/content/dhikr.ts`, `src/store/tasbeeh-store.ts`): 5 typed standard dhikr presets (user-approved; labelled as dhikr, not Quran text) plus custom dhikr, targets 33/99/100/∞, rounds, lifetime totals, react-native `Vibration` (no new native module).
- **Surah search:** `matchSurahs` / `foldLatinName` in `src/db/search.ts` (spelling-tolerant transliteration, English meaning, Arabic name, number). Shown as a Surahs section above the ayah results.
- **Khatm (gathering list)** in `user.db` migration v2 (`khatms`, `khatm_items`), with CRUD in `src/db/khatm.ts` (`useKhatmVersion` bump → screens reload). Quran items store only references (`ayahTo: null` = to the end of the surah); their text comes from the content DB. Non-Quranic duas are user-typed only. Presets in `src/content/khatm-defaults.ts`: a default list (1, 2:255, 2:285–286, 112 ×3, 113, 114, your dua) and Quranic duas by reference (verified against the DB ayah counts). Recite logic is `reciteTap` / `reciteProgress`. Screens: `khatm/index`, `khatm/[id]` (recite), `khatm/edit/[id]`. Entry points: Home quick actions, the Learn hub, Settings.
- Typed routes for new screens are generated when the dev server starts; if tsc rejects new route strings, run `npx expo start` briefly.
- Shell gotcha: never put Markdown with backticks inside a double-quoted bash `node -e "..."` string, because bash runs the backticked text as commands. Use the Edit tool or a quoted heredoc.
- **Compressed built-in recitation (user request, 2026-11-29):** the dev APK was 1.1 GB, mostly the 824 MB of built-in MP3s. `npm run pipeline:compress-audio` (`pipeline/align/compress_audio.py`) re-encodes Hudhaifi to **Ogg Opus, mono, ~32 kbps** (libsndfile `compression_level` 0.9, native 24 kHz): **824 MB → 411 MB**. Each source MP3 is verified against audio-manifest.json first; durations are unchanged, so word timings still apply (checked: all timed surahs fit). Files: `.recitation-compressed/hudhaifi/NNN.opus` (gitignored, **sent to EAS via `.easignore`**, which must mirror `.gitignore` otherwise). Checksums: `assets/content/audio-compressed-manifest.json` (committed). The plugin's `recitationSource` prefers the compressed set and verifies each file; the Play build now needs only one asset pack (`recitations_1`, 412 MB). The app plays `asset:///recitations/hudhaifi/NNN.opus` (`BUNDLED_EXTENSION` comes from the compressed manifest). Opus is Android-only here; iOS still streams/saves the original MP3s. **EAS uploads now include ~410 MB of audio from this PC, so `npm run pipeline:compress-audio` must be run before building on a fresh clone.**
- Never use `git checkout -- <file>` to undo prebuild's package.json edit when there are uncommitted changes: back up and restore the file instead.

- **Known gaps / next:** ayah-level audio sync (forced alignment), mushaf page view, custom adhan sound, app icon/splash, a Hijri date, iOS testing. On Windows the Write tool stores `\uXXXX` escapes in regexes as literal characters; this works the same but is harder to read.

## Decisions log

- 2026-11-28: Project root is `quran-app-offline` (the brief named `mobile-apps`, which did not exist).
- 2026-11-28: Use Node 24 LTS (Expo supports LTS releases only). Node is managed by Laravel Herd's nvm (`C:\Users\behram.khattak\.config\herd\bin\nvm\nvm.exe`); `C:\Program Files\nodejs` is a symlink it controls. Active: v24.22.3 (switch with `nvm use <version>`).
- 2026-11-28: Screens live in `src/app/` (SDK 58 template convention) instead of a top-level `app/`. All other code goes in `src/db`, `src/audio`, etc., as the brief says.
- 2026-11-28: Flattened the project: everything from `quran-offline/` (including `.git`, `node_modules` and hidden files) was moved up into `quran-app-offline/`, and the empty subfolder was deleted. The git history ("Initial commit") was kept, and CLAUDE.md is now tracked in the repo. `.claude/settings.json` (Expo plugin, committed) and `.claude/settings.local.json` (personal, gitignored) share one `.claude/` folder.
- 2026-11-28: Git was local-only until the user asked to publish. **Remote:** `origin` = https://github.com/behram-innovatix/Offline-Quran-App.git (github.com, not the company GHE server that `gh` is logged in to). Default branch `main`; day-to-day work on `develop`. Push only when the user asks. Keep making small commits after each step.
- 2026-11-28: The user said not to ask for permission between implementation steps. Proceed through the steps and keep explaining briefly. Still stop for global installs, accounts/logins, or a content source that fails.
- 2026-11-28: Removed the template demo (screens, components, hooks, constants, demo images, reset-project script) and replaced it with a minimal Stack layout and a placeholder home screen.
- 2026-11-28: Bengali translation switched from Zakaria to **Rowwad Translation Center v1.1.4 (`bengali_rwwad`)**. Zakaria is browse-only on quranenc.com, missing from `api/v1/translations/list`, and has no download files or version number. QuranEnc's terms require showing the version.
- 2026-11-28: Metadata source switched from QUL (login required) to **Tanzil quran-data.xml** (no login, CC BY 3.0). Check that its page breaks line up with KFGQPC v20 when the mushaf page view is built.
- 2026-11-28: Added `expo-localization` (pick the interface language from the phone) and `expo-network` (detect offline before downloads).
- 2026-11-28: The pipeline uses Node 24's built-in `node:sqlite` (SQLite 3.54.1, FTS5 enabled), so no native add-on is needed.
- 2026-11-28: Audio library is **expo-audio** instead of react-native-track-player. v5 (`@rntp/player`) is commercially licensed and fails TS on RN 0.88; v4.1.2 is stale with open Android bugs.
- 2026-11-28: Notifications library is **expo-notifications** instead of @notifee/react-native (archived; its README recommends expo-notifications). Use SCHEDULE_EXACT_ALARM (user-granted). Never use USE_EXACT_ALARM, which Play allows only for alarm/calendar apps.
- 2026-11-28: Android package / iOS bundle ID `com.innovatixsystems.quranoffline`; display name "The Noble Quran".
- 2026-11-28: No Android Studio needed; Android builds run on EAS (cloud).
