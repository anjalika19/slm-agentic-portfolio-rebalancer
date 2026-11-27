/**
 * History (FR-13 to FR-16).
 *
 *   - An overall score against real prices, with the honest context next to it:
 *     the agents saw a simulated market, and how often guessing would do as well.
 *   - Every rebalance, newest first: six ticker chips marked ✓ right / ✗ wrong /
 *     – not scored (Hold). Tap a month to open it with each card's result.
 */
import { router } from 'expo-router';
import { Suspense } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Loading } from '../../components/Loading';
import { SectionLabel } from '../../components/ui';
import { useIndex } from '../../data/hooks';
import type { MonthSummary } from '../../data/types';
import { dayLabel, monthLabel } from '../../format';
import { chanceByGuessing, chancePhrase } from '../../history/score';
import { cardStyle, DIRECTION_ICON, directionColor, display, mono, radius, spacing, useTheme } from '../../theme';

export { ErrorBoundary } from 'expo-router';

export default function HistoryScreen() {
  return (
    <Suspense fallback={<Loading />}>
      <History />
    </Suspense>
  );
}

function History() {
  const theme = useTheme();
  const index = useIndex();
  const overall = index.scorecard_overall;
  const months = [...index.months].reverse(); // newest first

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {overall && (
        <View style={[cardStyle(theme), styles.overall]}>
          <Text style={mono(12, theme.muted)}>ALL MONTHS · AGAINST REAL PRICES</Text>
          <Text style={display(30, theme.text)}>
            {overall.n_right} of {overall.n_scored} calls right
          </Text>
          <Text style={mono(13, theme.muted)}>
            {Math.round((overall.hit_rate ?? 0) * 100)}% · HOLDS NOT SCORED
          </Text>
          {/* The honest context, right next to the number (PRD 9.4, 9.5). */}
          <View style={[styles.context, { backgroundColor: theme.noticeBackground }]}>
            <Text style={[styles.contextText, { color: theme.noticeText }]}>
              The agents saw a simulated market; these are real prices.
            </Text>
            <Text style={[styles.contextText, { color: theme.noticeText }]}>
              With {overall.n_scored} calls, a coin flip gets {overall.n_right} or more{' '}
              {chancePhrase(chanceByGuessing(overall.n_scored, overall.n_right))}.
            </Text>
          </View>
          {index.prices && (
            <Text style={[styles.source, { color: theme.muted }]}>
              Real prices from Yahoo Finance via yfinance (adjusted close), fetched{' '}
              {dayLabel(index.prices.fetched_at.slice(0, 10))}. A Buy more is right if the stock beat the
              average of the 6 stocks over the month it was held; a Trim is right if it lagged.
            </Text>
          )}
        </View>
      )}

      <SectionLabel>EVERY REBALANCE · NEWEST FIRST</SectionLabel>
      {months.map((m) => (
        <MonthRow key={m.as_of} month={m} universe={index.universe} />
      ))}
    </ScrollView>
  );
}

function MonthRow({ month, universe }: { month: MonthSummary; universe: string[] }) {
  const theme = useTheme();
  const sc = month.scorecard;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/month/[asOf]', params: { asOf: month.as_of } })}
      accessibilityRole="button"
      accessibilityHint={`Opens the ${monthLabel(month.as_of)} rebalance`}
      style={({ pressed }) => [
        cardStyle(theme),
        styles.row,
        pressed && { boxShadow: 'none', transform: [{ translateX: 2 }, { translateY: 2 }] },
      ]}>
      <View style={styles.rowTop}>
        <View>
          <Text style={display(20, theme.text)}>{monthLabel(month.as_of)}</Text>
          <Text style={mono(11, theme.muted)}>HELD TO {dayLabel(month.hold_end).toUpperCase()}</Text>
        </View>
        {sc && (
          <View style={[styles.score, { backgroundColor: theme.noticeBackground }]}>
            <Text style={mono(12, theme.noticeText)}>
              {sc.n_right} / {sc.n_scored} RIGHT
            </Text>
          </View>
        )}
      </View>

      <View style={styles.chips}>
        {universe.map((t) => {
          const s = month.stocks[t];
          const result = s.outcome?.result;
          const mark = result === 'right' ? '✓' : result === 'wrong' ? '✗' : '–';
          return (
            <View
              key={t}
              style={[styles.chip, { backgroundColor: theme.tint[s.direction] }]}
              accessible
              accessibilityLabel={`${t}: ${s.label}, ${result ?? 'not scored'}`}>
              <Text style={[styles.chipText, { color: directionColor(theme, s.direction) }]}>
                {t} {DIRECTION_ICON[s.direction]}
              </Text>
              <Text style={[styles.mark, { color: result === 'wrong' ? theme.short : theme.text }]}>{mark}</Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  overall: { padding: spacing.lg, gap: spacing.sm },
  context: { borderRadius: radius.md, padding: spacing.md, gap: 4, marginTop: spacing.xs },
  contextText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  source: { fontSize: 12, lineHeight: 17 },
  row: { padding: spacing.lg, gap: spacing.md },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  score: { borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 5 },
  chipText: { fontSize: 13, fontWeight: '700' },
  mark: { fontSize: 13, fontWeight: '800' },
});
