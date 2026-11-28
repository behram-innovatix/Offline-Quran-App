# src/db

Database access with **expo-sqlite**.

- Opens the bundled, read-only content database (`quran.db`, built by `pipeline/`): Quran text, translations, metadata, and the FTS5 search index.
- Opens a separate user database for bookmarks and notes, kept in app-private storage on the phone.
- Exposes small typed query functions (for example `getSurahs()`, `getAyahs(surah)`, `searchAyahs(query)`). Screens never write SQL directly.
