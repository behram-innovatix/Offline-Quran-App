# pipeline/align — word timings for recitations

Generates word-by-word timings for each recitation file by **forced alignment** of the audio
against the verified KFGQPC text in `assets/content/quran.db`. It uses Meta's MMS aligner
(`torchaudio.pipelines.MMS_FA`). Output: `assets/content/timings/<reciter>.json`, which
`npm run pipeline:build` loads into the `recitation_timings` table.

## One-time setup (project-local, nothing global)

```powershell
py -3.14 -m venv pipeline/align/.venv
pipeline/align/.venv/Scripts/python.exe -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
pipeline/align/.venv/Scripts/python.exe -m pip install soundfile soxr numpy uroman
```

The first run downloads the MMS model (~1.2 GB) into the user's torch cache.

## Run

```powershell
npm run pipeline:align -- --reciter hudhaifi --surahs all   # bundled surahs first, then the rest
npm run pipeline:align -- --reciter ayyub --surahs 1,18,36
npm run pipeline:build                                      # load timings into quran.db
```

- Finished surahs are cached by the audio file's SHA-256 and skipped on later runs.
- Long surahs are aligned in chunks of whole ayahs. This was checked on surah 8: the chunked
  and single-pass results differ by a median of 0 ms and at most 300 ms.
- Quality checks (strictly increasing word times, within the file, mean token probability
  ≥ 0.35) reject a surah rather than store wrong timings.
- Cross-check: Hudhaifi ayah starts agree with mp3quran's independent ayah timings to within
  a 0.7–0.9 s median (theirs mark the breath before an ayah).
- CPU only: roughly 10 minutes per hour of audio on an i7-1355U.

## Compressed built-in recitation (smaller app)

```powershell
npm run pipeline:compress-audio
```

Re-encodes the built-in reciter (Hudhaifi) to **Ogg Opus, mono, ~32 kbps** (about half the size
of the 64 kbps MP3s; 824 MB → ~410 MB). Every source MP3 is verified against
`assets/content/audio-manifest.json` first. Durations are checked to be unchanged, so word
timings made from the MP3s still apply.

- Output files: `.recitation-compressed/hudhaifi/NNN.opus`. These are **gitignored** but **not
  ignored in `.easignore`**, so EAS builds receive them and GitHub never stores them.
- Checksums: `assets/content/audio-compressed-manifest.json` (committed). The build plugin
  `plugins/with-recitation-assets.js` verifies every file against it, and fails the build with
  a clear message if the files are missing (run the command above first).
- Keep `.easignore` in sync with `.gitignore` (EAS uses it instead of `.gitignore`).
