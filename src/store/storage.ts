import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/** On-device key-value storage. Nothing here ever leaves the phone. */
export const storage = createMMKV({ id: 'quran-offline-settings' });

/** Adapter so zustand's `persist` middleware can save to MMKV. */
export const mmkvStateStorage: StateStorage = {
  getItem: (key) => storage.getString(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => {
    storage.remove(key);
  },
};
