// Test-only setup. Runs before each test file.

// react-native-mmkv loads its native (Nitro) module on import, which does not exist
// in Jest. Replace it with an in-memory store that has the same small API we use.
jest.mock('react-native-mmkv', () => {
  const createMMKV = () => {
    const data = new Map<string, string | number | boolean>();
    return {
      set: (key: string, value: string | number | boolean) => {
        data.set(key, value);
      },
      getString: (key: string) => {
        const v = data.get(key);
        return typeof v === 'string' ? v : undefined;
      },
      getNumber: (key: string) => {
        const v = data.get(key);
        return typeof v === 'number' ? v : undefined;
      },
      getBoolean: (key: string) => {
        const v = data.get(key);
        return typeof v === 'boolean' ? v : undefined;
      },
      remove: (key: string) => data.delete(key),
      clearAll: () => data.clear(),
      getAllKeys: () => [...data.keys()],
    };
  };
  return { createMMKV };
});
