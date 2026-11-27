/** Shown by <Suspense> while data loads. */
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

export function Loading() {
  const theme = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <ActivityIndicator accessibilityLabel="Loading" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
