import type { SQLiteDatabase } from 'expo-sqlite';

import { normalizeArabic } from '@/utils/arabic-normalize';

export interface City {
  id: number;
  name: string;
  countryName: string;
  latitude: number;
  longitude: number;
  population: number;
}

interface CityRow {
  id: number;
  name: string;
  country_name: string;
  latitude: number;
  longitude: number;
  population: number;
}

const ARABIC = /[؀-ۿ]/;

/** Lowercase, accent-free key used for prefix search (matches the pipeline's search_key). */
export function citySearchKey(s: string): string {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Escapes LIKE wildcards so user input is matched literally. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Cities whose name starts with the query (Latin) or contains it (Arabic), biggest first. */
export async function searchCities(db: SQLiteDatabase, query: string, limit = 40): Promise<City[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  let rows: CityRow[];
  if (ARABIC.test(q)) {
    const key = `%${escapeLike(normalizeArabic(q))}%`;
    rows = await db.getAllAsync<CityRow>(
      `SELECT id, name, country_name, latitude, longitude, population FROM cities
        WHERE arabic_search LIKE ? ESCAPE '\\' ORDER BY population DESC LIMIT ?`,
      key,
      limit,
    );
  } else {
    const key = `${escapeLike(citySearchKey(q))}%`;
    rows = await db.getAllAsync<CityRow>(
      `SELECT id, name, country_name, latitude, longitude, population FROM cities
        WHERE search_key LIKE ? ESCAPE '\\' ORDER BY population DESC LIMIT ?`,
      key,
      limit,
    );
  }
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    countryName: r.country_name,
    latitude: r.latitude,
    longitude: r.longitude,
    population: r.population,
  }));
}
