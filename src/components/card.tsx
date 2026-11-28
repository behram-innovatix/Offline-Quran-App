import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { PressableScale } from './pressable-scale';
import { useThemeColors } from './theme';

/** Soft, raised card shadow (iOS shadow + Android elevation). */
export function raised(shadowColor: string): ViewStyle {
  return {
    shadowColor,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  };
}

/**
 * A rounded, raised card that slides and fades in. Pressable (with a gentle shrink)
 * when `onPress` is given. `index` staggers the entrance of cards in a list.
 */
export function Card({
  title,
  children,
  onPress,
  style,
  index = 0,
}: {
  title?: string;
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  index?: number;
}) {
  const colors = useThemeColors();
  const content = (
    <>
      {title ? <Text style={[styles.title, { color: colors.textMuted }]}>{title}</Text> : null}
      {children}
    </>
  );
  const cardStyle = [
    styles.card,
    { backgroundColor: colors.card, borderColor: colors.border },
    raised(colors.shadow),
    style,
  ];
  const entering = FadeInDown.delay(Math.min(index, 8) * 60)
    .springify()
    .damping(18);
  return (
    <Animated.View entering={entering}>
      {onPress ? (
        <PressableScale accessibilityRole="button" onPress={onPress} style={cardStyle}>
          {content}
        </PressableScale>
      ) : (
        <Animated.View style={cardStyle}>{content}</Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  title: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
});
