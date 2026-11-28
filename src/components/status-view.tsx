import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useThemeColors } from './theme';

/** Centered loading spinner or message. */
export function StatusView({ message, loading = false }: { message: string; loading?: boolean }) {
  const colors = useThemeColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      <Text style={[styles.text, { color: colors.textMuted }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  text: { fontSize: 15, textAlign: 'center' },
});
