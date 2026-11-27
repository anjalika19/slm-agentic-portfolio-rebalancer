/** History (FR-13 to FR-16). Placeholder in this commit; built next. */
import { StyleSheet, Text, View } from 'react-native';

import { spacing, useTheme } from '../../theme';

export default function HistoryScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>History is next</Text>
      <Text style={[styles.body, { color: theme.muted }]}>
        Past rebalances, and how each call compared with real prices.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '700' },
  body: { fontSize: 14, textAlign: 'center' },
});
