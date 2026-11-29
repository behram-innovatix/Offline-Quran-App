"""
Compress the built-in reciter's recitation to Opus (mono, ~32 kbps) to make the app smaller.

  npm run pipeline:compress-audio

Each source MP3 must first match the SHA-256 in assets/content/audio-manifest.json (it is
reused from the local caches or downloaded over HTTPS). The audio is decoded, mixed to mono
and re-encoded as Ogg Opus at the source sample rate. The length is kept exactly (checked
per file), so the word timings made from the original recording stay valid.

Output:
  .recitation-compressed/<reciter>/NNN.opus       (gitignored; uploaded to EAS via .easignore)
  assets/content/audio-compressed-manifest.json  (committed: SHA-256, size and duration of every file)
"""

from __future__ import annotations

import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from align import MANIFEST_PATH, ROOT, audio_file, sha256_file  # noqa: E402

RECITER = "hudhaifi"
# libsndfile maps compression level to Opus bitrate; 0.9 gives ~32 kbps mono.
COMPRESSION_LEVEL = 0.9
OUT_DIR = ROOT / ".recitation-compressed" / RECITER
OUT_MANIFEST = ROOT / "assets" / "content" / "audio-compressed-manifest.json"
CACHE_DIRS = [ROOT / ".recitation-cache" / RECITER]


def source_mp3(reciter: dict, surah: int) -> Path:
    """A verified original MP3: from the build cache if present, else via align.audio_file."""
    entry = reciter["files"][str(surah)]
    for d in CACHE_DIRS:
        p = d / f"{surah:03d}.mp3"
        if p.exists() and p.stat().st_size == entry["bytes"] and sha256_file(p) == entry["sha256"]:
            return p
    return audio_file(reciter, surah)  # downloads and verifies if needed


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    reciter = next(r for r in manifest["reciters"] if r["id"] == RECITER)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    files: dict[str, dict] = {}
    total_in = total_out = 0
    for surah in range(1, 115):
        src = source_mp3(reciter, surah)
        data, rate = sf.read(str(src), dtype="float32", always_2d=True)
        mono = data.mean(axis=1)
        duration = len(mono) / rate
        out = OUT_DIR / f"{surah:03d}.opus"
        sf.write(str(out), mono, rate, format="OGG", subtype="OPUS", compression_level=COMPRESSION_LEVEL)
        back = sf.info(str(out))
        if abs(back.frames / back.samplerate - duration) > 0.05:
            raise SystemExit(f"Surah {surah}: duration changed ({duration:.3f}s -> {back.duration:.3f}s)")
        files[str(surah)] = {
            "sha256": sha256_file(out),
            "bytes": out.stat().st_size,
            "durationMs": round(duration * 1000),
            "sourceSha256": reciter["files"][str(surah)]["sha256"],
        }
        total_in += src.stat().st_size
        total_out += out.stat().st_size
        if surah % 10 == 0 or surah == 114:
            print(f"  {surah}/114  {total_in / 1e6:.0f} MB -> {total_out / 1e6:.0f} MB", flush=True)

    OUT_MANIFEST.write_text(
        json.dumps(
            {
                "reciterId": RECITER,
                "format": "ogg-opus",
                "extension": "opus",
                "channels": 1,
                "compressionLevel": COMPRESSION_LEVEL,
                "generatedAt": datetime.now(timezone.utc).isoformat(),
                "note": "Compressed from the checksum-verified KFGQPC recordings (sourceSha256). Same length as the originals.",
                "totalBytes": total_out,
                "files": files,
            },
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Done: {total_in / 1e6:.0f} MB -> {total_out / 1e6:.0f} MB. Wrote {OUT_MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
