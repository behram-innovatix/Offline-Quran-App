import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import { DEFAULT_KHATM_ITEMS, type KhatmItemSpec } from '@/content/khatm-defaults';

import { getUserDb } from './user-db';

/**
 * Khatm lists live in the user's own database (user.db). Quran items store only
 * references (surah + ayah range); their text is read from the content database.
 */

export interface KhatmItem {
  id: number;
  position: number;
  kind: 'ayahs' | 'dua';
  surah: number | null;
  ayahFrom: number | null;
  /** null = to the end of the surah */
  ayahTo: number | null;
  title: string | null;
  text: string | null;
  repeat: number;
}

export interface Khatm {
  id: number;
  title: string;
  isDefault: boolean;
  items: KhatmItem[];
}

export const MAX_REPEAT = 1000;

export function clampRepeat(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_REPEAT, Math.max(1, Math.round(n)));
}

/** Validates an ayah range against the surah's ayah count (from the content DB). */
export function isValidAyahRange(from: number, to: number | null, ayahCount: number): boolean {
  const end = to ?? ayahCount;
  return (
    Number.isInteger(from) && Number.isInteger(end) && from >= 1 && end >= from && end <= ayahCount
  );
}

interface ItemRow {
  id: number;
  position: number;
  kind: 'ayahs' | 'dua';
  surah: number | null;
  ayah_from: number | null;
  ayah_to: number | null;
  title: string | null;
  text: string | null;
  repeat: number;
}

const toItem = (r: ItemRow): KhatmItem => ({
  id: r.id,
  position: r.position,
  kind: r.kind,
  surah: r.surah,
  ayahFrom: r.ayah_from,
  ayahTo: r.ayah_to,
  title: r.title,
  text: r.text,
  repeat: r.repeat,
});

async function insertItems(db: SQLiteDatabase, khatmId: number, specs: readonly KhatmItemSpec[]) {
  let position = 0;
  for (const s of specs) {
    if (s.kind === 'ayahs') {
      await db.runAsync(
        `INSERT INTO khatm_items (khatm_id, position, kind, surah, ayah_from, ayah_to, repeat)
         VALUES (?, ?, 'ayahs', ?, ?, ?, ?)`,
        khatmId,
        position++,
        s.surah,
        s.ayahFrom,
        s.ayahTo,
        clampRepeat(s.repeat),
      );
    } else {
      await db.runAsync(
        `INSERT INTO khatm_items (khatm_id, position, kind, title, text, repeat)
         VALUES (?, ?, 'dua', ?, ?, ?)`,
        khatmId,
        position++,
        s.title,
        s.text,
        clampRepeat(s.repeat),
      );
    }
  }
}

/** Creates the ready-made khatm the first time. */
async function ensureDefault(db: SQLiteDatabase, defaultTitle: string): Promise<void> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) n FROM khatms');
  if ((row?.n ?? 0) > 0) return;
  const now = Date.now();
  const res = await db.runAsync(
    'INSERT INTO khatms (title, is_default, created_at, updated_at) VALUES (?, 1, ?, ?)',
    defaultTitle,
    now,
    now,
  );
  await insertItems(db, res.lastInsertRowId, DEFAULT_KHATM_ITEMS);
}

export async function listKhatms(defaultTitle: string): Promise<Khatm[]> {
  const db = await getUserDb();
  await ensureDefault(db, defaultTitle);
  const khatms = await db.getAllAsync<{ id: number; title: string; is_default: number }>(
    'SELECT id, title, is_default FROM khatms ORDER BY is_default DESC, updated_at DESC',
  );
  const out: Khatm[] = [];
  for (const k of khatms) {
    const items = await db.getAllAsync<ItemRow>(
      'SELECT * FROM khatm_items WHERE khatm_id = ? ORDER BY position',
      k.id,
    );
    out.push({ id: k.id, title: k.title, isDefault: k.is_default === 1, items: items.map(toItem) });
  }
  return out;
}

export async function getKhatm(id: number): Promise<Khatm | null> {
  const db = await getUserDb();
  const k = await db.getFirstAsync<{ id: number; title: string; is_default: number }>(
    'SELECT id, title, is_default FROM khatms WHERE id = ?',
    id,
  );
  if (!k) return null;
  const items = await db.getAllAsync<ItemRow>(
    'SELECT * FROM khatm_items WHERE khatm_id = ? ORDER BY position',
    id,
  );
  return { id: k.id, title: k.title, isDefault: k.is_default === 1, items: items.map(toItem) };
}

async function touch(db: SQLiteDatabase, khatmId: number) {
  await db.runAsync('UPDATE khatms SET updated_at = ? WHERE id = ?', Date.now(), khatmId);
}

async function renumber(db: SQLiteDatabase, khatmId: number) {
  const ids = await db.getAllAsync<{ id: number }>(
    'SELECT id FROM khatm_items WHERE khatm_id = ? ORDER BY position, id',
    khatmId,
  );
  for (let i = 0; i < ids.length; i++) {
    await db.runAsync('UPDATE khatm_items SET position = ? WHERE id = ?', i, ids[i]!.id);
  }
}

export async function createKhatm(title: string): Promise<number> {
  const db = await getUserDb();
  const now = Date.now();
  const res = await db.runAsync(
    'INSERT INTO khatms (title, is_default, created_at, updated_at) VALUES (?, 0, ?, ?)',
    title.trim() || '—',
    now,
    now,
  );
  useKhatmVersion.getState().bump();
  return res.lastInsertRowId;
}

export async function renameKhatm(id: number, title: string): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('UPDATE khatms SET title = ? WHERE id = ?', title.trim() || '—', id);
  await touch(db, id);
  useKhatmVersion.getState().bump();
}

export async function deleteKhatm(id: number): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('DELETE FROM khatm_items WHERE khatm_id = ?', id);
  await db.runAsync('DELETE FROM khatms WHERE id = ?', id);
  useKhatmVersion.getState().bump();
}

/** Puts the ready-made items back into the default khatm. */
export async function resetDefaultKhatm(id: number): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('DELETE FROM khatm_items WHERE khatm_id = ?', id);
  await insertItems(db, id, DEFAULT_KHATM_ITEMS);
  await touch(db, id);
  useKhatmVersion.getState().bump();
}

export async function addKhatmItem(khatmId: number, spec: KhatmItemSpec): Promise<void> {
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(position) + 1, 0) n FROM khatm_items WHERE khatm_id = ?',
    khatmId,
  );
  const position = row?.n ?? 0;
  if (spec.kind === 'ayahs') {
    await db.runAsync(
      `INSERT INTO khatm_items (khatm_id, position, kind, surah, ayah_from, ayah_to, repeat)
       VALUES (?, ?, 'ayahs', ?, ?, ?, ?)`,
      khatmId,
      position,
      spec.surah,
      spec.ayahFrom,
      spec.ayahTo,
      clampRepeat(spec.repeat),
    );
  } else {
    await db.runAsync(
      `INSERT INTO khatm_items (khatm_id, position, kind, title, text, repeat)
       VALUES (?, ?, 'dua', ?, ?, ?)`,
      khatmId,
      position,
      spec.title.trim(),
      spec.text.trim(),
      clampRepeat(spec.repeat),
    );
  }
  await touch(db, khatmId);
  useKhatmVersion.getState().bump();
}

export async function updateKhatmItem(
  khatmId: number,
  itemId: number,
  changes: { repeat?: number; title?: string; text?: string },
): Promise<void> {
  const db = await getUserDb();
  if (changes.repeat !== undefined) {
    await db.runAsync(
      'UPDATE khatm_items SET repeat = ? WHERE id = ?',
      clampRepeat(changes.repeat),
      itemId,
    );
  }
  if (changes.title !== undefined) {
    await db.runAsync(
      'UPDATE khatm_items SET title = ? WHERE id = ?',
      changes.title.trim(),
      itemId,
    );
  }
  if (changes.text !== undefined) {
    await db.runAsync('UPDATE khatm_items SET text = ? WHERE id = ?', changes.text.trim(), itemId);
  }
  await touch(db, khatmId);
  useKhatmVersion.getState().bump();
}

export async function removeKhatmItem(khatmId: number, itemId: number): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('DELETE FROM khatm_items WHERE id = ?', itemId);
  await renumber(db, khatmId);
  await touch(db, khatmId);
  useKhatmVersion.getState().bump();
}

/** Moves an item one place up (-1) or down (+1). */
export async function moveKhatmItem(khatmId: number, itemId: number, dir: -1 | 1): Promise<void> {
  const db = await getUserDb();
  await renumber(db, khatmId);
  const items = await db.getAllAsync<{ id: number; position: number }>(
    'SELECT id, position FROM khatm_items WHERE khatm_id = ? ORDER BY position',
    khatmId,
  );
  const i = items.findIndex((x) => x.id === itemId);
  const j = i + dir;
  const a = items[i];
  const b = items[j];
  if (!a || !b) return;
  await db.runAsync('UPDATE khatm_items SET position = ? WHERE id = ?', b.position, a.id);
  await db.runAsync('UPDATE khatm_items SET position = ? WHERE id = ?', a.position, b.id);
  await touch(db, khatmId);
  useKhatmVersion.getState().bump();
}

/** Bumped after every change so all khatm screens reload together. */
export const useKhatmVersion = create<{ version: number; bump: () => void }>()((set) => ({
  version: 0,
  bump: () => set((s) => ({ version: s.version + 1 })),
}));
