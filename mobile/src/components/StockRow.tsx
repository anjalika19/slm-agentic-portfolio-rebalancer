/**
 * One stock on This Month (see src/month/rows.ts for what each role gets).
 *
 *   Owner → why + plain-English facts. Tap to open the stock.
 *   PM    → recommendation + how much to move (D20), then a "Review the evidence"
 *           button that opens the stock with the evidence already expanded.
 *           Once the PM has answered, the button is replaced by their verdict.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ISODate } from '../data/types';
import type { OutcomeLine } from '../history/score';
import type { StockRowModel } from '../month/rows';
import { cardStyle, display, mono, radius, spacing, useTheme } from '../theme';
import { LabelChip } from './LabelChip';

export function StockRow({
  row,
  asOf,
  pm,
  outcome = null,
  yourCall = null,
}: {
  row: StockRowModel;
  asOf: ISODate;
  pm: boolean;
  /** Past months only: this call's result against real prices. */
  outcome?: OutcomeLine | null;
  /** PM only: their saved verdict on this stock, e.g. "✓ You agreed with Trim". */
  yourCall?: string | null;
}) {
  const theme = useTheme();
  const open = (review: boolean) =>
    router.push({
      pathname: '/month/[asOf]/[ticker]',
      // review=1 tells the stock screen to open with the evidence expanded.
      params: review ? { asOf, ticker: row.ticker, review: '1' } : { asOf, ticker: row.ticker },
    });

  const outcomeStrip = outcome && (
    <View
      style={[
        styles.outcome,
        {
          backgroundColor:
            outcome.tone === 'right' ? theme.tint.long : outcome.tone === 'wrong' ? theme.tint.short : theme.tint.neutral,
        },
      ]}>
      <Text
        style={[
          styles.outcomeText,
          { color: outcome.tone === 'right' ? theme.long : outcome.tone === 'wrong' ? theme.short : theme.neutral },
        ]}>
        {outcome.mark} {outcome.text}
      </Text>
    </View>
  );

  const header = (
    <View style={styles.top}>
      <View style={styles.name}>
        <Text style={display(22, theme.text)}>{row.ticker}</Text>
        <Text style={mono(11, theme.muted)} numberOfLines={1}>
          {row.sector.toUpperCase()}
        </Text>
      </View>
      <LabelChip direction={row.direction} label={row.label} />
    </View>
  );

  if (!pm) {
    // Owner: the whole card is one button.
    // We navigate in onPress rather than wrapping in <Link asChild>: Link's Slot
    // rejects array/function styles like the pressed-state style below.
    return (
      <Pressable
        onPress={() => open(false)}
        style={({ pressed }) => [
          cardStyle(theme),
          styles.card,
          // Pressing sinks the card into its shadow.
          pressed && { boxShadow: 'none', transform: [{ translateX: 2 }, { translateY: 2 }] },
        ]}
        accessibilityRole="button"
        accessibilityHint={`Opens ${row.ticker} details`}>
        {header}
        {row.why && <Text style={[styles.why, { color: theme.text }]}>{row.why}</Text>}
        {row.facts.map((fact) => (
          <View key={fact} style={[styles.fact, { backgroundColor: theme.background }]}>
            <Text style={[styles.bullet, { color: theme[row.direction] }]}>●</Text>
            <Text style={[styles.factText, { color: theme.text }]}>{fact}</Text>
          </View>
        ))}
        {outcomeStrip}
      </Pressable>
    );
  }

  // PM: the card holds two separate buttons side by side (never one inside the
  // other): the top opens the stock, the bottom opens it with the evidence ready.
  return (
    <View style={[cardStyle(theme), styles.card]}>
      <Pressable
        onPress={() => open(false)}
        style={({ pressed }) => [styles.pmTop, { opacity: pressed ? 0.6 : 1 }]}
        accessibilityRole="button"
        accessibilityHint={`Opens ${row.ticker} details`}>
        {header}
        {/* The one number a PM needs at a glance: how much to move. */}
        <Text style={display(19, theme[row.direction])}>{row.size ?? 'No change: keep as it is'}</Text>
      </Pressable>
      {outcomeStrip}

      {yourCall ? (
        <View style={[styles.tag, { backgroundColor: theme.noticeBackground }]}>
          <Text style={[styles.tagText, { color: theme.noticeText }]}>{yourCall}</Text>
        </View>
      ) : (
        <Pressable
          onPress={() => open(true)}
          accessibilityRole="button"
          accessibilityHint={`Opens the evidence for ${row.ticker} so you can agree or disagree`}
          style={({ pressed }) => [
            styles.review,
            { borderColor: theme.outline, backgroundColor: pressed ? theme.background : theme.card },
          ]}>
          <Text style={display(15, theme.text)}>Review the evidence</Text>
          <Text style={mono(12, theme.muted)}>DO YOU AGREE? →</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.sm },
  pmTop: { gap: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { flexShrink: 1, gap: 2 },
  why: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  fact: { flexDirection: 'row', gap: spacing.sm, borderRadius: 10, padding: spacing.sm, paddingRight: spacing.md },
  bullet: { fontSize: 9, lineHeight: 20 },
  factText: { flex: 1, fontSize: 14, lineHeight: 20 },
  review: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  outcome: { borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  outcomeText: { fontSize: 13, fontWeight: '700' },
  tag: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 4 },
  tagText: { fontSize: 12, fontWeight: '700' },
});
