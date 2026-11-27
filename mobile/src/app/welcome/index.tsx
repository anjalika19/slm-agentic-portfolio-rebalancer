/** The first screen (D15): illustration, one line about the app, Let's get started. */
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DemoBadge, PrimaryButton } from '../../components/ui';
import { DebateTable } from '../../illustration/DebateTable';
import { display, spacing, useTheme } from '../../theme';

export default function IntroScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions(); // updates on rotation / split screen
  const art = Math.min(width - spacing.xl * 2, 420);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <DemoBadge />
        <View style={styles.art}>
          <DebateTable width={art} />
        </View>
        <Text style={[display(36, theme.text), styles.center]}>Agentic Rebalancer</Text>
        <Text style={[styles.line, { color: theme.muted }]}>
          Four AI analysts debate your portfolio every month, then tell you what to do and why.
        </Text>
        <View style={styles.spacer} />
        <PrimaryButton title="Let's get started" onPress={() => router.push('/welcome/name')} />
        <Text style={[styles.caption, { color: theme.muted }]}>
          Using a demo portfolio of six US stocks for now.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.xl, gap: spacing.md },
  art: { alignItems: 'center', marginVertical: spacing.md },
  center: { textAlign: 'center' },
  line: { fontSize: 17, lineHeight: 24, textAlign: 'center', paddingHorizontal: spacing.sm },
  spacer: { flexGrow: 1, minHeight: spacing.xl },
  caption: { fontSize: 13, textAlign: 'center' },
});
