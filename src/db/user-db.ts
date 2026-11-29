import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

/**
 * The user's own data (bookmarks, notes and khatm lists), in a separate database on the phone.
 * It is never replaced by content updates and never leaves the device.
 */
const USER_DB_NAME = 'user.db';

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS bookmarks (
     ayah_id INTEGER PRIMARY KEY,
     surah INTEGER NOT NULL,
     ayah INTEGER NOT NULL,
     created_at INTEGER NOT NULL
   );
   CREATE TABLE IF NOT EXISTS notes (
     ayah_id INTEGER PRIMARY KEY,
     surah INTEGER NOT NULL,
     ayah INTEGER NOT NULL,
     text TEXT NOT NULL,
     updated_at INTEGER NOT NULL
   );`,
  // v2: khatm lists (recitation lists of Quran ayahs and duas, with repeat counts).
  `CREATE TABLE IF NOT EXISTS khatms (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     is_default INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL
   );
   CREATE TABLE IF NOT EXISTS khatm_items (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     khatm_id INTEGER NOT NULL REFERENCES khatms(id) ON DELETE CASCADE,
     position INTEGER NOT NULL,
     kind TEXT NOT NULL CHECK (kind IN ('ayahs', 'dua')),
     surah INTEGER,
     ayah_from INTEGER,
     ayah_to INTEGER,
     title TEXT,
     text TEXT,
     repeat INTEGER NOT NULL DEFAULT 1
   );
   CREATE INDEX IF NOT EXISTS khatm_items_by_khatm ON khatm_items(khatm_id, position);`,
];

let dbPromise: Promise<SQLiteDatabase> | null = null;

async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    if (sql === undefined) break;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}

export function getUserDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await openDatabaseAsync(USER_DB_NAME);
      await db.execAsync('PRAGMA journal_mode = WAL');
      await migrate(db);
      return db;
    })();
  }
  return dbPromise;
}

export interface Bookmark {
  ayahId: number;
  surah: number;
  ayah: number;
  createdAt: number;
}

export interface Note {
  ayahId: number;
  surah: number;
  ayah: number;
  text: string;
  updatedAt: number;
}

/** In-memory copy of bookmarks and notes so every screen updates together. */
interface UserDataState {
  loaded: boolean;
  bookmarks: Map<number, Bookmark>;
  notes: Map<number, Note>;
  load: () => Promise<void>;
  toggleBookmark: (ref: { ayahId: number; surah: number; ayah: number }) => Promise<void>;
  saveNote: (ref: { ayahId: number; surah: number; ayah: number }, text: string) => Promise<void>;
}

export const useUserData = create<UserDataState>()((set, get) => ({
  loaded: false,
  bookmarks: new Map(),
  notes: new Map(),
  load: async () => {
    if (get().loaded) return;
    const db = await getUserDb();
    const b = await db.getAllAsync<{
      ayah_id: number;
      surah: number;
      ayah: number;
      created_at: number;
    }>('SELECT ayah_id, surah, ayah, created_at FROM bookmarks');
    const n = await db.getAllAsync<{
      ayah_id: number;
      surah: number;
      ayah: number;
      text: string;
      updated_at: number;
    }>('SELECT ayah_id, surah, ayah, text, updated_at FROM notes');
    set({
      loaded: true,
      bookmarks: new Map(
        b.map((r) => [
          r.ayah_id,
          { ayahId: r.ayah_id, surah: r.surah, ayah: r.ayah, createdAt: r.created_at },
        ]),
      ),
      notes: new Map(
        n.map((r) => [
          r.ayah_id,
          {
            ayahId: r.ayah_id,
            surah: r.surah,
            ayah: r.ayah,
            text: r.text,
            updatedAt: r.updated_at,
          },
        ]),
      ),
    });
  },
  toggleBookmark: async ({ ayahId, surah, ayah }) => {
    const db = await getUserDb();
    const next = new Map(get().bookmarks);
    if (next.has(ayahId)) {
      await db.runAsync('DELETE FROM bookmarks WHERE ayah_id = ?', ayahId);
      next.delete(ayahId);
    } else {
      const createdAt = Date.now();
      await db.runAsync(
        'INSERT OR REPLACE INTO bookmarks (ayah_id, surah, ayah, created_at) VALUES (?, ?, ?, ?)',
        ayahId,
        surah,
        ayah,
        createdAt,
      );
      next.set(ayahId, { ayahId, surah, ayah, createdAt });
    }
    set({ bookmarks: next });
  },
  saveNote: async ({ ayahId, surah, ayah }, text) => {
    const db = await getUserDb();
    const next = new Map(get().notes);
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      await db.runAsync('DELETE FROM notes WHERE ayah_id = ?', ayahId);
      next.delete(ayahId);
    } else {
      const updatedAt = Date.now();
      await db.runAsync(
        'INSERT OR REPLACE INTO notes (ayah_id, surah, ayah, text, updated_at) VALUES (?, ?, ?, ?, ?)',
        ayahId,
        surah,
        ayah,
        trimmed,
        updatedAt,
      );
      next.set(ayahId, { ayahId, surah, ayah, text: trimmed, updatedAt });
    }
    set({ notes: next });
  },
}));
