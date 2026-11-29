/**
 * Expo config plugin: builds the default reciter's complete recitation (all 114 surahs)
 * into the Android app, so every surah plays offline straight after install.
 *
 * - Files are taken from local copies or downloaded over HTTPS, and every file must
 *   match the SHA-256 in assets/content/audio-manifest.json (otherwise the build fails).
 *   They are cached in .recitation-cache/ (gitignored), so the audio never goes into git.
 * - APK builds (development / preview): files go into android/app/src/main/assets.
 * - Play Store builds (AAB, env RECITATION_DELIVERY=asset-pack): Google Play limits the
 *   base app to 200 MB, so the files go into install-time asset packs. Play installs
 *   them together with the app; they are read through the same asset:/// paths.
 *
 * If assets/content/audio-compressed-manifest.json exists for the reciter, the compressed
 * Opus files (npm run pipeline:compress-audio, made from the verified MP3s) are built in
 * instead, each verified against that manifest. The app plays
 * asset:///recitations/<reciter>/NNN.<ext> (ext = opus or mp3).
 */
const crypto = require('crypto');
const fs = require('fs');
const https = require('https');
const path = require('path');

const { withAppBuildGradle, withDangerousMod, withSettingsGradle } = require('expo/config-plugins');

/** Keep each asset pack well under Play's per-pack limit. */
const MAX_PACK_BYTES = 450 * 1024 * 1024;

function readManifest(projectRoot) {
  const file = path.join(projectRoot, 'assets', 'content', 'audio-manifest.json');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * Where the built-in files come from: the compressed Opus set when its manifest exists
 * (smaller app), otherwise the original MP3s from audio-manifest.json.
 */
function recitationSource(projectRoot, reciter) {
  const compressedManifest = path.join(
    projectRoot,
    'assets',
    'content',
    'audio-compressed-manifest.json',
  );
  if (fs.existsSync(compressedManifest)) {
    const m = JSON.parse(fs.readFileSync(compressedManifest, 'utf8'));
    if (m.reciterId === reciter.id) {
      return {
        ext: m.extension,
        files: m.files,
        getFile: async (surah) => {
          const entry = m.files[String(surah)];
          const file = path.join(
            projectRoot,
            '.recitation-compressed',
            reciter.id,
            nnn(surah) + '.' + m.extension,
          );
          if (!entry || !fs.existsSync(file) || sha256File(file) !== entry.sha256) {
            throw new Error(
              'with-recitation-assets: compressed recitation file missing or changed: ' +
                file +
                '. Run "npm run pipeline:compress-audio" (see pipeline/align/README.md).',
            );
          }
          return file;
        },
      };
    }
  }
  return {
    ext: 'mp3',
    files: reciter.files,
    getFile: (surah) => ensureFile(projectRoot, reciter, surah),
  };
}

function nnn(surah) {
  return String(surah).padStart(3, '0');
}

/** Splits the surahs into asset packs by size (deterministic, from the manifest). */
function planPacks(source) {
  const packs = [];
  let current = { name: `recitations_${packs.length + 1}`, surahs: [], bytes: 0 };
  for (let surah = 1; surah <= 114; surah++) {
    const bytes = source.files[String(surah)].bytes;
    if (current.bytes + bytes > MAX_PACK_BYTES && current.surahs.length > 0) {
      packs.push(current);
      current = { name: `recitations_${packs.length + 1}`, surahs: [], bytes: 0 };
    }
    current.surahs.push(surah);
    current.bytes += bytes;
  }
  packs.push(current);
  return packs;
}

function sha256File(file) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(file));
  return hash.digest('hex');
}

function download(url, dest, redirects = 5) {
  return new Promise((resolve, reject) => {
    if (!url.startsWith('https://')) {
      reject(new Error(`Refusing non-HTTPS URL ${url}`));
      return;
    }
    const req = https.get(url, { headers: { 'User-Agent': 'quran-offline-build' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        download(new URL(res.headers.location, url).toString(), dest, redirects - 1).then(
          resolve,
          reject,
        );
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`Download failed (${res.statusCode}): ${url}`));
        return;
      }
      const tmp = `${dest}.part`;
      const out = fs.createWriteStream(tmp);
      res.pipe(out);
      out.on('finish', () =>
        out.close(() => fs.rename(tmp, dest, (e) => (e ? reject(e) : resolve()))),
      );
      out.on('error', reject);
    });
    req.setTimeout(600000, () => req.destroy(new Error(`Timeout: ${url}`)));
    req.on('error', reject);
  });
}

/** Returns a verified local path for one surah file, downloading it if needed. */
async function ensureFile(projectRoot, reciter, surah) {
  const entry = reciter.files[String(surah)];
  const name = `${nnn(surah)}.mp3`;
  const cacheDir = path.join(projectRoot, '.recitation-cache', reciter.id);
  const candidates = [
    path.join(cacheDir, name),
    path.join(projectRoot, 'pipeline', 'align', 'work', reciter.id, name),
  ];
  for (const file of candidates) {
    if (
      fs.existsSync(file) &&
      fs.statSync(file).size === entry.bytes &&
      sha256File(file) === entry.sha256
    ) {
      return file;
    }
  }
  fs.mkdirSync(cacheDir, { recursive: true });
  const dest = path.join(cacheDir, name);
  const url = reciter.urlTemplate.replace('{NNN}', nnn(surah));
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await download(url, dest);
      if (sha256File(dest) === entry.sha256) return dest;
      fs.rmSync(dest, { force: true });
      throw new Error(`Checksum mismatch for ${url}`);
    } catch (err) {
      if (attempt === 3) throw err;
    }
  }
  throw new Error(`Could not get ${url}`);
}

function copyInto(files, destDir, reciterId, ext) {
  const dir = path.join(destDir, 'recitations', reciterId);
  fs.mkdirSync(dir, { recursive: true });
  for (const { surah, file } of files) {
    fs.copyFileSync(file, path.join(dir, `${nnn(surah)}.${ext}`));
  }
}

function withRecitationAssets(config, props = {}) {
  const reciterId = props.reciter ?? 'hudhaifi';
  const usePacks = process.env.RECITATION_DELIVERY === 'asset-pack';

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const { projectRoot, platformProjectRoot } = cfg.modRequest;
      const reciter = readManifest(projectRoot).reciters.find((r) => r.id === reciterId);
      if (!reciter) throw new Error(`with-recitation-assets: unknown reciter ${reciterId}`);
      const source = recitationSource(projectRoot, reciter);

      const files = [];
      for (let surah = 1; surah <= 114; surah++) {
        files.push({ surah, file: await source.getFile(surah) });
      }

      if (usePacks) {
        for (const pack of planPacks(source)) {
          const moduleDir = path.join(platformProjectRoot, pack.name);
          fs.mkdirSync(moduleDir, { recursive: true });
          fs.writeFileSync(
            path.join(moduleDir, 'build.gradle'),
            `plugins {\n  id 'com.android.asset-pack'\n}\n\nassetPack {\n  packName = "${pack.name}"\n  dynamicDelivery {\n    deliveryType = "install-time"\n  }\n}\n`,
          );
          copyInto(
            files.filter((f) => pack.surahs.includes(f.surah)),
            path.join(moduleDir, 'src', 'main', 'assets'),
            reciterId,
            source.ext,
          );
        }
      } else {
        copyInto(
          files,
          path.join(platformProjectRoot, 'app', 'src', 'main', 'assets'),
          reciterId,
          source.ext,
        );
      }
      return cfg;
    },
  ]);

  if (usePacks) {
    config = withSettingsGradle(config, (cfg) => {
      const reciter = readManifest(cfg.modRequest.projectRoot).reciters.find(
        (r) => r.id === reciterId,
      );
      for (const pack of planPacks(recitationSource(cfg.modRequest.projectRoot, reciter))) {
        const line = `include ':${pack.name}'`;
        if (!cfg.modResults.contents.includes(line)) cfg.modResults.contents += `\n${line}\n`;
      }
      return cfg;
    });
    config = withAppBuildGradle(config, (cfg) => {
      const reciter = readManifest(cfg.modRequest.projectRoot).reciters.find(
        (r) => r.id === reciterId,
      );
      const names = planPacks(recitationSource(cfg.modRequest.projectRoot, reciter))
        .map((p) => `":${p.name}"`)
        .join(', ');
      if (!cfg.modResults.contents.includes('assetPacks')) {
        cfg.modResults.contents = cfg.modResults.contents.replace(
          /android\s*\{/,
          (m) => `${m}\n    assetPacks = [${names}]`,
        );
      }
      return cfg;
    });
  }

  // Store .opus files uncompressed inside the app (Android already does this for .mp3),
  // so the player can seek within long surahs instantly instead of re-inflating the file.
  config = withAppBuildGradle(config, (cfg) => {
    const marker = "noCompress 'opus'";
    if (!cfg.modResults.contents.includes(marker)) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /android\s*\{/,
        (m) => `${m}\n    androidResources {\n        ${marker}\n    }`,
      );
    }
    return cfg;
  });
  return config;
}

module.exports = withRecitationAssets;
module.exports.planPacks = planPacks;
module.exports.recitationSource = recitationSource;
