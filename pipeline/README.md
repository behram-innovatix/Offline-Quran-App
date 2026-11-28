# pipeline

Node.js + TypeScript scripts that build the app's bundled content. They run on the developer's computer, never inside the app.

1. Download every source (KFGQPC Hafs text + font, Tanzil simple-clean, the QuranEnc translations, QUL metadata) over HTTPS.
2. Save the license and version information next to each source.
3. Record SHA-256 checksums and verify them on every run.
4. Build the bundled SQLite database (with FTS5 search) and copy it and the font into the app's assets.

**Rule:** if any source fails to download or verify, the pipeline stops. Nothing is ever typed or substituted by hand.
