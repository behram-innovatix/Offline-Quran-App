import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

/** App icons: SF Symbols on iOS, Material Symbols on Android (both bundled with expo-symbols). */
const ICONS = {
  home: { ios: 'house', android: 'home' },
  quran: { ios: 'book', android: 'menu_book' },
  prayer: { ios: 'clock', android: 'schedule' },
  qibla: { ios: 'location.north.line', android: 'explore' },
  settings: { ios: 'gearshape', android: 'settings' },
  search: { ios: 'magnifyingglass', android: 'search' },
  bookmark: { ios: 'bookmark', android: 'bookmark' },
  bookmarkAdd: { ios: 'bookmark', android: 'bookmark_add' },
  note: { ios: 'square.and.pencil', android: 'edit_note' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  pause: { ios: 'pause.fill', android: 'pause' },
  stop: { ios: 'stop.fill', android: 'stop' },
  download: { ios: 'arrow.down.circle', android: 'download' },
  delete: { ios: 'trash', android: 'delete' },
  check: { ios: 'checkmark.circle', android: 'check_circle' },
  location: { ios: 'location', android: 'my_location' },
  headphones: { ios: 'headphones', android: 'headphones' },
  close: { ios: 'xmark', android: 'close' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  learn: { ios: 'graduationcap', android: 'school' },
  chart: { ios: 'chart.bar', android: 'bar_chart' },
  history: { ios: 'clock.arrow.circlepath', android: 'history_edu' },
  quiz: { ios: 'questionmark.circle', android: 'quiz' },
  sun: { ios: 'sun.max', android: 'light_mode' },
  moon: { ios: 'moon', android: 'dark_mode' },
  autoTheme: { ios: 'circle.lefthalf.filled', android: 'brightness_auto' },
  sparkle: { ios: 'sparkles', android: 'auto_awesome' },
  tasbeeh: { ios: 'hand.tap', android: 'touch_app' },
  khatm: { ios: 'list.bullet.rectangle', android: 'list_alt' },
  up: { ios: 'chevron.up', android: 'keyboard_arrow_up' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  plus: { ios: 'plus', android: 'add' },
  minus: { ios: 'minus', android: 'remove' },
} as const satisfies Record<string, { ios: string; android: string }>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName;
  size?: number;
  color: ColorValue;
}) {
  const icon = ICONS[name];
  return (
    <SymbolView name={{ ios: icon.ios, android: icon.android }} size={size} tintColor={color} />
  );
}
