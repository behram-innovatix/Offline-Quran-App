"""
Word-level forced alignment of a reciter's per-surah recordings to the verified
KFGQPC text, using Meta's MMS forced-alignment model (torchaudio.pipelines.MMS_FA).

  pipeline\\align\\.venv\\Scripts\\python.exe -I pipeline\\align\\align.py --reciter hudhaifi --surahs bundled

Output: assets/content/timings/<reciter>.json
  For each aligned surah: the audio file's SHA-256 (timings only apply to that exact
  file), per-ayah [start_ms, end_ms], and per-word [ayah, char_start, char_end, start_ms].
  Ayah 0 = the basmala header (text of ayah 1:1). Character offsets point into the
  unchanged KFGQPC text; the app only colours spans of it.

The text is read from assets/content/quran.db (built and checksum-verified by the
pipeline). Nothing is typed by hand. Surahs that fail the quality checks are left
out, so the app shows no highlighting rather than wrong highlighting.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import shutil
import sqlite3
import sys
import time
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr
import torch
import torchaudio
import torchaudio.functional as F
import uroman

ROOT = Path(__file__).resolve().parents[2]
DB_PATH = ROOT / "assets" / "content" / "quran.db"
MANIFEST_PATH = ROOT / "assets" / "content" / "audio-manifest.json"
BUNDLED_DIR = ROOT / "assets" / "audio"
WORK_DIR = ROOT / "pipeline" / "align" / "work"
OUT_DIR = ROOT / "assets" / "content" / "timings"

BUNDLED_SURAHS = [1, 18, 36, 55, 56, 67, *range(78, 115)]
SAMPLE_RATE = 16000
CHUNK_SECONDS = 30
PAD_SECONDS = 1
# Largest single-pass alignment table (frames x states). torchaudio's CPU forced_align indexes
# this table with 32-bit integers and crashes (access violation) above ~2.1e9 cells, so stay well
# below; longer surahs are aligned in chunks of whole ayahs.
MAX_TABLE_BYTES = 1_500_000_000
# Mean per-token probability below this is treated as a failed alignment.
MIN_MEAN_PROB = 0.35

# Arabic letters (not marks): hamza..yeh, plus alef wasla and extended letters.
LETTER = re.compile(r"[ء-يٱ-ۓە]")
# Quranic annotation marks and tatweel are removed before romanization (they are not spoken).
NOT_SPOKEN = re.compile(r"[ـۖ-ۭ]")
LATIN_ONLY = re.compile(r"[^a-z']")


@dataclass
class Word:
    ayah: int  # 0 = basmala header
    start: int  # char offset in that ayah's text
    end: int
    roman: str


def split_words(text: str, ayah: int, roman: uroman.Uroman) -> list[Word]:
    """Whitespace-separated words of the unchanged text. Tokens with no letters
    (standalone pause marks) are merged into the previous word."""
    words: list[Word] = []
    for m in re.finditer(r"\S+", text):
        token = m.group(0)
        if not LETTER.search(token):
            if words:
                words[-1].end = m.end()
            continue
        spoken = NOT_SPOKEN.sub("", token)
        r = LATIN_ONLY.sub("", roman.romanize_string(spoken, lcode="ara").lower())
        if not r:
            if words:
                words[-1].end = m.end()
            continue
        words.append(Word(ayah, m.start(), m.end(), r))
    return words


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def audio_file(reciter: dict, surah: int) -> Path:
    """Bundled file if present, else download to the work dir. Always checksum-verified."""
    entry = reciter["files"][str(surah)]
    nnn = f"{surah:03d}"
    for candidate in (BUNDLED_DIR / reciter["id"] / f"{nnn}.mp3", WORK_DIR / reciter["id"] / f"{nnn}.mp3"):
        if candidate.exists() and sha256_file(candidate) == entry["sha256"]:
            return candidate
    url = reciter["urlTemplate"].replace("{NNN}", nnn)
    if not url.startswith("https://"):
        raise SystemExit(f"Refusing non-HTTPS URL {url}")
    target = WORK_DIR / reciter["id"] / f"{nnn}.mp3"
    target.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "quran-offline-content-pipeline"})
    with urllib.request.urlopen(req, timeout=600) as res, target.open("wb") as out:
        while chunk := res.read(1 << 20):
            out.write(chunk)
    if sha256_file(target) != entry["sha256"]:
        target.unlink()
        raise SystemExit(f"Surah {surah}: downloaded file does not match audio-manifest.json")
    return target


def load_audio(path: Path) -> torch.Tensor:
    data, sr = sf.read(str(path), dtype="float32", always_2d=True)
    mono = data.mean(axis=1)
    if sr != SAMPLE_RATE:
        mono = soxr.resample(mono, sr, SAMPLE_RATE)
    return torch.from_numpy(np.ascontiguousarray(mono, dtype=np.float32)).unsqueeze(0)


@torch.inference_mode()
def emissions(model: torch.nn.Module, wave: torch.Tensor) -> tuple[torch.Tensor, float]:
    """Log-probabilities per 20 ms frame, computed in padded 30 s chunks and stitched
    by sample position so long files do not drift."""
    total = wave.size(1)
    hop = 320  # wav2vec2 frame stride in samples
    chunk = CHUNK_SECONDS * SAMPLE_RATE
    pad = PAD_SECONDS * SAMPLE_RATE
    n_frames = math.ceil(total / hop)
    out: list[torch.Tensor] = []
    for start in range(0, total, chunk):
        end = min(total, start + chunk)
        a = max(0, start - pad)
        b = min(total, end + pad)
        em, _ = model(wave[:, a:b])
        first = (start - a) // hop
        count = math.ceil((end - start) / hop)
        piece = em[0, first : first + count]
        if piece.size(0) < count:  # very end of the file
            piece = torch.cat([piece, piece[-1:].expand(count - piece.size(0), -1)])
        out.append(piece)
    em = torch.cat(out)[:n_frames]  # (frames, vocabulary)
    return em.unsqueeze(0), total / em.size(0)


def align_surah(model, dictionary, star_id, roman, conn, reciter, surah):
    ayahs = conn.execute(
        "SELECT ayah, text_uthmani FROM ayahs WHERE surah = ? ORDER BY ayah", (surah,)
    ).fetchall()
    words: list[Word] = []
    if surah not in (1, 9):
        basmala = conn.execute("SELECT text_uthmani FROM ayahs WHERE id = 1").fetchone()[0]
        words += split_words(basmala, 0, roman)
    for ayah, text in ayahs:
        words += split_words(text, ayah, roman)

    path = audio_file(reciter, surah)
    wave = load_audio(path)
    duration_ms = round(wave.size(1) / SAMPLE_RATE * 1000)
    em, samples_per_frame = emissions(model, wave)
    total_frames = em.size(1)
    ms = lambda frame: round(frame * samples_per_frame / SAMPLE_RATE * 1000)

    word_ids = [[dictionary[c] for c in w.roman if c in dictionary] for w in words]
    total_tokens = sum(len(ids) for ids in word_ids) + 2
    table = total_frames * (2 * total_tokens + 1)
    frames_per_token = total_frames / total_tokens

    if table <= MAX_TABLE_BYTES:
        groups = [list(range(len(words)))]
    else:
        # Long surah: align in chunks of whole ayahs. Each chunk's audio window is
        # generous; the closing <star> absorbs the following chunk's speech.
        budget = MAX_TABLE_BYTES / 4
        group_tokens = int(math.sqrt(budget / (2 * 1.6 * frames_per_token)))
        groups, current, count = [], [], 0
        for i, w in enumerate(words):
            starts_new_ayah = i > 0 and w.ayah != words[i - 1].ayah and words[i - 1].ayah != 0
            if starts_new_ayah and count >= group_tokens:
                groups.append(current)
                current, count = [], 0
            current.append(i)
            count += len(word_ids[i])
        if current:
            groups.append(current)

    start_frames: list[int] = []
    probs: list[float] = []
    pos = 0
    last_end_frame = 0
    for gi, group in enumerate(groups):
        tokens = [star_id] + [t for i in group for t in word_ids[i]] + [star_id]
        if gi == len(groups) - 1:
            window_end = total_frames
        else:
            est = int(sum(len(word_ids[i]) for i in group) * frames_per_token)
            window_end = min(total_frames, pos + int(est * 1.6) + 500)
        window = em[:, pos:window_end]
        if window.size(1) < len(tokens):
            return None, f"failed: audio window too short for chunk {gi + 1}/{len(groups)}"
        aligned, scores = F.forced_align(window, torch.tensor([tokens], dtype=torch.int32), blank=0)
        spans = F.merge_tokens(aligned[0], scores[0].exp(), blank=0)
        if len(spans) != len(tokens):
            return None, f"failed: {len(spans)} spans for {len(tokens)} tokens (chunk {gi + 1})"
        k = 1
        for i in group:
            n = len(word_ids[i])
            start_frames.append(pos + spans[k].start)
            probs += [s.score for s in spans[k : k + n]]
            k += n
        last_end_frame = pos + spans[-2].end
        pos = last_end_frame

    mean_prob = float(np.mean(probs))
    out_words = [[w.ayah, w.start, w.end, ms(f)] for w, f in zip(words, start_frames)]
    chunk_note = f", {len(groups)} chunks" if len(groups) > 1 else ""

    # Quality checks.
    starts = [w[3] for w in out_words]
    if any(b <= a for a, b in zip(starts, starts[1:])):
        return None, "failed: word times not strictly increasing"
    if starts[-1] >= duration_ms:
        return None, "failed: words beyond the end of the audio"
    if mean_prob < MIN_MEAN_PROB:
        return None, f"failed: low confidence (mean token probability {mean_prob:.2f})"

    last_end = ms(last_end_frame)  # end of the last word, before the closing star
    ayah_times = []
    for ayah, _ in ayahs:
        ws = [w for w in out_words if w[0] == ayah]
        ayah_times.append(ws[0][3])
    ayah_ranges = [
        [start, ayah_times[i + 1] if i + 1 < len(ayah_times) else last_end]
        for i, start in enumerate(ayah_times)
    ]
    return {
        "sha256": reciter["files"][str(surah)]["sha256"],
        "durationMs": duration_ms,
        "meanProb": round(mean_prob, 3),
        "ayahs": ayah_ranges,
        "words": out_words,
    }, f"ok (mean token probability {mean_prob:.2f}, {len(out_words)} words{chunk_note})"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--reciter", required=True)
    ap.add_argument("--surahs", default="bundled", help="'bundled', 'all' (bundled first), or e.g. 1,18,36")
    ap.add_argument("--max-table", type=float, default=None, help="testing: force chunking (bytes)")
    ap.add_argument("--out", default=None, help="testing: write to this file instead")
    args = ap.parse_args()

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    reciter = next((r for r in manifest["reciters"] if r["id"] == args.reciter), None)
    if not reciter:
        raise SystemExit(f"Unknown reciter {args.reciter}")
    if args.surahs == "bundled":
        surahs = BUNDLED_SURAHS
    elif args.surahs == "all":
        surahs = BUNDLED_SURAHS + [s for s in range(1, 115) if s not in BUNDLED_SURAHS]
    else:
        surahs = [int(s) for s in args.surahs.split(",")]

    global MAX_TABLE_BYTES
    if args.max_table:
        MAX_TABLE_BYTES = int(args.max_table)
    out_path = Path(args.out) if args.out else OUT_DIR / f"{args.reciter}.json"
    result = (
        json.loads(out_path.read_text(encoding="utf-8"))
        if out_path.exists()
        else {"reciterId": args.reciter, "surahs": {}}
    )
    result["model"] = "torchaudio.pipelines.MMS_FA (Meta MMS forced aligner)"
    result["generatedAt"] = datetime.now(timezone.utc).isoformat()

    bundle = torchaudio.pipelines.MMS_FA
    model = bundle.get_model(with_star=True).eval()
    dictionary = bundle.get_dict(star="*")
    star_id = dictionary["*"]
    roman = uroman.Uroman()
    # Read the text from a private copy so the app database can be rebuilt while this runs.
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    text_db = WORK_DIR / "quran-text.db"
    shutil.copyfile(DB_PATH, text_db)
    conn = sqlite3.connect(f"file:{text_db}?mode=ro", uri=True)
    torch.set_num_threads(max(1, torch.get_num_threads()))

    for surah in surahs:
        key = str(surah)
        existing = result["surahs"].get(key)
        if existing and existing.get("sha256") == reciter["files"][key]["sha256"]:
            print(f"surah {surah}: already aligned", flush=True)
            continue
        t0 = time.time()
        data, note = align_surah(model, dictionary, star_id, roman, conn, reciter, surah)
        print(f"surah {surah}: {note} [{time.time() - t0:.0f}s]", flush=True)
        if data:
            result["surahs"][key] = data
            OUT_DIR.mkdir(parents=True, exist_ok=True)
            result["surahs"] = dict(sorted(result["surahs"].items(), key=lambda kv: int(kv[0])))
            out_path.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")

    print(f"Aligned surahs in {out_path}: {len(result['surahs'])}")


if __name__ == "__main__":
    sys.exit(main())
