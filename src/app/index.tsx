import { StyleSheet, Text, View } from 'react-native';

/** Placeholder home screen. Replaced by the surah list in step 7. */
export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text>Quran Offline</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
