import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useThemeColors } from './theme';

/** A rounded card with an optional title; pressable when `onPress` is given. */
export function Card({
  title,
  children,
  onPress,
  style,
}: {
  title?: string;
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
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
    style,
  ];
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={cardStyle}>
      {content}
    </Pressable>
  ) : (
    <View style={cardStyle}>{content}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  title: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
});
