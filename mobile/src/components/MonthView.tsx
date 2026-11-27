/**
 * One month's rebalance: used by This Month (the latest run) and by any month
 * opened from History (FR-14: same screens).
 *
 * useIndex() may "suspend" while index.json loads; the screen that renders
 * MonthView wraps it in <Suspense fallback={<Loading />}>.
 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useIndex } from '../data/hooks';
import type { Direction, ISODate } from '../data/types';
import { verdictLine } from '../feedback/feedback';
import { useFeedback } from '../feedback/FeedbackContext';
import { dayLabel, monthLabel, plural } from '../format';
import { outcomeLine } from '../history/score';
import { rowsForRole } from '../month/rows';
import { portfolioId } from '../profile/profile';
import { useSignedInProfile } from '../profile/ProfileContext';
import { DIRECTION_ICON, display, mono, radius, spacing, useTheme } from '../theme';
import { DemoNotice } from './DemoNotice';
import { HowItWorks } from './HowItWorks';
import { RegimeBanner } from './RegimeBanner';
import { StockRow } from './StockRow';
import { SectionLabel } from './ui';

export function MonthView({
  asOf,
  isLatest,
  showOutcomes = false,
}: {
  asOf: ISODate;
  isLatest: boolean;
  /** Opened from History: show each call's result against real prices (FR-15). */
  showOutcomes?: boolean;
}) {
  const theme = useTheme();
  const index = useIndex();
  const profile = useSignedInProfile();
  const feedback = useFeedback();
  const pm = profile.role === 'pm';

  const month = index.months.find((m) => m.as_of === asOf);
  if (!month) throw new Error(`No rebalance on ${asOf}`); // caught by the route's ErrorBoundary

  const rows = rowsForRole(index, month, profile.role);
  const total = index.universe.length;
  const counts = { long: 0, neutral: 0, short: 0 };
  for (const s of Object.values(month.stocks)) counts[s.direction] += 1;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <View style={styles.header}>
        <Text style={mono(12, theme.muted)}>{isLatest ? 'LATEST REBALANCE' : 'REBALANCE'}</Text>
        <Text style={display(34, theme.text)}>{monthLabel(month.as_of)}</Text>
        <Text style={[styles.subtitle, { color: theme.muted }]}>
          Rebalanced {dayLabel(month.as_of)} · held to {dayLabel(month.hold_end)}
        </Text>
        <Text style={mono(11, theme.muted)} numberOfLines={1} ellipsizeMode="tail">
          PORTFOLIO {portfolioId(index.portfolio_initials, profile)}
        </Text>
        {showOutcomes && month.scorecard && (
          <View style={[styles.scoreLine, { backgroundColor: theme.noticeBackground }]}>
            <Text style={[styles.scoreText, { color: theme.noticeText }]}>
              {month.scorecard.n_right} of {month.scorecard.n_scored} calls right against real prices (agents saw a
              simulated market)
            </Text>
          </View>
        )}
      </View>

      {/* This month at a glance: how many stocks got each label. */}
      <View style={styles.tiles}>
        {(['long', 'neutral', 'short'] as Direction[]).map((d) => (
          <View key={d} style={[styles.tile, { backgroundColor: theme.tint[d] }]}>
            <Text style={display(26, theme[d])}>{counts[d]}</Text>
            <Text style={[styles.tileLabel, { color: theme[d] }]}>
              {DIRECTION_ICON[d]} {index.labels[d]}
            </Text>
          </View>
        ))}
      </View>

      <DemoNotice />
      {pm && <RegimeBanner regime={month.regime} />}
      <HowItWorks month={month} total={total} />

      <SectionLabel>
        {plural(total, 'stock').toUpperCase()} · {month.n_debated} DEBATED
        {pm ? ' · CONTESTED FIRST' : ''}
      </SectionLabel>

      {rows.map((row) => {
        const fb = pm ? feedback.get(month.as_of, row.ticker) : null;
        return (
          <StockRow
            key={row.ticker}
            row={row}
            asOf={month.as_of}
            pm={pm}
            outcome={showOutcomes ? outcomeLine(month.stocks[row.ticker], profile.role) : null}
            yourCall={fb ? verdictLine(fb, index.labels, index.agent_names.standard) : null}
          />
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  header: { gap: 2 },
  subtitle: { fontSize: 13, marginTop: 2 },
  scoreLine: { borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginTop: spacing.sm },
  scoreText: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center', gap: 2 },
  tileLabel: { fontSize: 12, fontWeight: '700' },
});
