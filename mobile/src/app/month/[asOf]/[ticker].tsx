/**
 * Stock detail (FR-8 to FR-12).
 *   Owner → label, plain-English why + facts, "The evidence".
 *   PM    → label, how much to move (D20), the full reasoning (why, how it was
 *           decided, where the debate leaned), "Key evidence", then "Your call".
 *           Arriving via "Review the evidence" (?review=1) opens the evidence.
 * The round-by-round debate replay comes next.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { Suspense } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Evidence } from '../../../components/Evidence';
import { LabelChip } from '../../../components/LabelChip';
import { Loading } from '../../../components/Loading';
import { YourCall } from '../../../components/YourCall';
import { useIndex, useMonthSummary } from '../../../data/hooks';
import { monthLabel } from '../../../format';
import { decidedByLine, leanedLine } from '../../../month/rows';
import { useSignedInProfile } from '../../../profile/ProfileContext';
import { cardStyle, display, mono, spacing, useTheme } from '../../../theme';

export { ErrorBoundary } from 'expo-router';

export default function StockScreen() {
  const { asOf, ticker, review } = useLocalSearchParams<{ asOf: string; ticker: string; review?: string }>();
  return (
    <>
      <Stack.Screen options={{ title: `${ticker} · ${monthLabel(asOf)}` }} />
      <Suspense fallback={<Loading />}>
        <StockDetail asOf={asOf} ticker={ticker} review={review === '1'} />
      </Suspense>
    </>
  );
}

function StockDetail({ asOf, ticker, review }: { asOf: string; ticker: string; review: boolean }) {
  const theme = useTheme();
  const index = useIndex();
  const profile = useSignedInProfile();
  const pm = profile.role === 'pm';
  const month = useMonthSummary(asOf);
  const stock = month.stocks[ticker];
  if (!stock) throw new Error(`${ticker} is not in the ${asOf} rebalance`);
  const leaned = leanedLine(index, stock);

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content}>
      <View style={[cardStyle(theme), styles.card]}>
        <View style={styles.row}>
          <Text style={display(34, theme.text)}>{ticker}</Text>
          <LabelChip direction={stock.direction} label={stock.label} />
        </View>

        {pm ? (
          <>
            <Text style={display(20, theme[stock.direction])}>
              {stock.size?.text ?? 'No change: keep as it is'}
            </Text>
            <Text style={[styles.why, { color: theme.text }]}>{stock.why.standard}</Text>
            <Text style={mono(12, theme.muted)}>{decidedByLine(stock).toUpperCase()}</Text>
            {leaned && <Text style={[styles.leaned, { color: theme.muted }]}>↺ {leaned}</Text>}
            {stock.size && <Text style={[styles.rule, { color: theme.muted }]}>{index.size_rule}</Text>}
          </>
        ) : (
          <>
            <Text style={[styles.why, { color: theme.text }]}>{stock.why.owner}</Text>
            {stock.key_facts.map((f) => (
              <View key={f.name + f.agent} style={[styles.fact, { backgroundColor: theme.background }]}>
                <Text style={[styles.bullet, { color: theme[stock.direction] }]}>●</Text>
                <Text style={[styles.factText, { color: theme.text }]}>{f.plain}</Text>
              </View>
            ))}
          </>
        )}
      </View>

      {/* Its own Suspense: the month file loads only now, without blocking the card above. */}
      <Suspense fallback={<ActivityIndicator style={styles.spinner} accessibilityLabel="Loading evidence" />}>
        <Evidence
          asOf={asOf}
          ticker={ticker}
          role={profile.role}
          committed={stock.direction}
          initiallyOpen={pm && review}
        />
      </Suspense>

      {pm && <YourCall asOf={asOf} ticker={ticker} direction={stock.direction} label={stock.label} />}

      <Text style={[styles.next, { color: theme.muted }]}>
        {stock.debated
          ? 'The round-by-round debate replay is coming next.'
          : 'The agents agreed on this stock, so there was no debate.'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  card: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  why: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  leaned: { fontSize: 13, fontStyle: 'italic' },
  rule: { fontSize: 12, lineHeight: 17 },
  fact: { flexDirection: 'row', gap: spacing.sm, borderRadius: 10, padding: spacing.sm, paddingRight: spacing.md },
  bullet: { fontSize: 9, lineHeight: 21 },
  factText: { flex: 1, fontSize: 15, lineHeight: 21 },
  spinner: { marginVertical: spacing.lg },
  next: { fontSize: 14, textAlign: 'center' },
});
