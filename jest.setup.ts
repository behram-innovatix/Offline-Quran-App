// Test-only setup. Runs before each test file.

// Reanimated 4 initialises native modules on import, which do not exist in Jest. Tests check
// behaviour, not motion, so this small stand-in covers the Reanimated API the app uses:
// animated components render as plain components, values apply instantly, and entrance
// animations are no-ops.
jest.mock('react-native-reanimated', () => {
  const RN = jest.requireActual('react-native');
  const builder: Record<string, unknown> = {};
  for (const m of ['delay', 'springify', 'damping', 'duration', 'stiffness', 'mass']) {
    builder[m] = () => builder;
  }
  const createAnimatedComponent = <T>(Component: T) => Component;
  const Animated = {
    View: RN.View,
    Text: RN.Text,
    ScrollView: RN.ScrollView,
    createAnimatedComponent,
  };
  return {
    __esModule: true,
    default: Animated,
    createAnimatedComponent,
    useSharedValue: <T>(initial: T) => {
      let value = initial;
      return {
        get: () => value,
        set: (v: T) => {
          value = v;
        },
        value,
      };
    },
    useAnimatedStyle: (fn: () => object) => fn(),
    withSpring: <T>(v: T) => v,
    withTiming: <T>(v: T) => v,
    FadeIn: builder,
    FadeInDown: builder,
    FadeInRight: builder,
  };
});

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
