/**
 * "Show the evidence" on a stock's screen (approved: both roles).
 *
 *   Owner → one plain-English sentence per agent, with what that agent said.
 *   PM    → first, a highlighted "Most important evidence" box with the 2-3 numbers
 *           that drove the call (the stock's key facts); then every number each
 *           agent cited, with the ✓ legend stated up front.
 *
 * Collapsed by default. It reads the month's detail file (useMonth), which is
 * loaded lazily the first time any stock from that month is opened; the parent
 * wraps this in its own <Suspense> so the rest of the screen doesn't wait.
 * Labelled as simulated data, per PRD 9.4.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useIndex, useMonth, useMonthSummary } from '../data/hooks';
import type { Direction, ISODate, Ticker } from '../data/types';
import type { Role } from '../profile/profile';
import { AGENT_COLORS, cardStyle, DIRECTION_ICON, directionColor, display, mono, radius, spacing, useTheme } from '../theme';

export function Evidence({
  asOf,
  ticker,
  role,
  committed,
  initiallyOpen = false,
}: {
  asOf: ISODate;
  ticker: Ticker;
  role: Role;
  committed: Direction;
  /** Open on arrival, e.g. when a PM taps "Review the evidence". */
  initiallyOpen?: boolean;
}) {
  const theme = useTheme();
  const index = useIndex();
  const month = useMonth(asOf);
  const detail = month.stocks[ticker];
  const keyFacts = useMonthSummary(asOf).stocks[ticker].key_facts;
  const [open, setOpen] = useState(initiallyOpen);
  const pm = role === 'pm';

  // Which way a number must point to support the recommendation (none for Hold).
  const supports = { long: 'bullish', short: 'bearish', neutral: null }[committed];

  return (
    <View style={[cardStyle(theme), styles.card]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}>
        <Text style={display(17, theme.text)}>{pm ? 'Key evidence' : 'The evidence'}</Text>
        <Text style={mono(12, theme.accent)}>{open ? 'HIDE' : pm ? 'SHOW ALL EVIDENCE' : 'SHOW'}</Text>
      </Pressable>

      {open && (
        <>
          {pm && (
            <>
              {/* Said explicitly: these are the numbers that drove the call. */}
              <View style={[styles.top3, { backgroundColor: theme.tint[committed] }]}>
                <Text style={mono(12, directionColor(theme, committed))}>
                  MOST IMPORTANT EVIDENCE FOR {DIRECTION_ICON[committed]} {index.labels[committed].toUpperCase()}
                </Text>
                {keyFacts.length > 0 ? (
                  <>
                    {keyFacts.map((f) => (
                      <View key={f.agent + f.name} style={styles.tableRow}>
                        <View style={[styles.dot, styles.factDot, { backgroundColor: AGENT_COLORS[f.agent] }]} />
                        <Text style={[styles.metric, { color: theme.text }]}>
                          <Text style={styles.bold}>{index.agent_names.standard[f.agent]}:</Text> {f.table_label}
                        </Text>
                        <Text style={[mono(13, theme.text), styles.value]}>{f.value_text}</Text>
                      </View>
                    ))}
                    <Text style={[styles.note, { color: theme.text }]}>
                      The strongest numbers pointing the same way as the call, from the agents who made it.
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.note, { color: theme.text }]}>
                    No single number drove this call: the agents&apos; evidence pointed both ways, so they
                    settled on {index.labels[committed]}.
                  </Text>
                )}
              </View>
              <Text style={mono(12, theme.muted)}>EVERYTHING THE AGENTS CITED</Text>
              {supports && (
                <View>
                  <Text style={[styles.note, { color: theme.muted }]}>
                    <Text style={{ color: theme[committed], fontWeight: '700' }}>✓</Text>
                    {'  '}supports the {index.labels[committed]} call
                  </Text>
                  <Text style={[styles.note, { color: theme.muted }]}>
                    <Text style={styles.bold}>·</Text>
                    {'  '}neutral, or points the other way
                  </Text>
                </View>
              )}
            </>
          )}
          {index.agents.map((agent) => {
            const view = detail.phase1[agent];
            const name = index.agent_names[pm ? 'standard' : 'owner'][agent];
            return (
              <View key={agent} style={[styles.agent, { backgroundColor: theme.background }]}>
                <View style={styles.agentHeader}>
                  <View style={[styles.dot, { backgroundColor: AGENT_COLORS[agent] }]} />
                  <Text style={display(15, theme.text)}>{name}</Text>
                  <View style={[styles.says, { backgroundColor: theme.tint[view.direction] }]}>
                    <Text style={[styles.saysText, { color: directionColor(theme, view.direction) }]}>
                      {DIRECTION_ICON[view.direction]} {index.labels[view.direction]}
                    </Text>
                  </View>
                  {pm && (
                    <Text style={[mono(11, theme.muted), styles.sure]}>{Math.round(view.confidence * 100)}% SURE</Text>
                  )}
                </View>

                {pm ? (
                  // An aligned table: mark | metric (wraps) | value (right-aligned, monospace).
                  view.cited.map((c, i) => {
                    const backs = supports !== null && c.reads === supports;
                    return (
                      <View
                        key={c.name}
                        style={[styles.tableRow, i > 0 && { borderTopColor: theme.hairline, borderTopWidth: 1 }]}>
                        <Text style={[styles.mark, { color: backs ? theme[committed] : theme.muted }]}>
                          {backs ? '✓' : '·'}
                        </Text>
                        <Text style={[styles.metric, { color: backs ? theme.text : theme.muted }]}>{c.table_label}</Text>
                        <Text style={[mono(13, backs ? theme.text : theme.muted), styles.value]}>{c.value_text}</Text>
                      </View>
                    );
                  })
                ) : (
                  <Text style={[styles.plain, { color: theme.text }]}>{detail.plain_reasons[agent].text}</Text>
                )}
              </View>
            );
          })}
          <Text style={[styles.footnote, { color: theme.muted }]}>
            Simulated market data the agents saw, not real prices.
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  agent: { gap: spacing.xs, borderRadius: radius.md, padding: spacing.md },
  agentHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap', marginBottom: 2 },
  sure: { marginLeft: 'auto' },
  tableRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: 6 },
  mark: { width: 14, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  metric: { flex: 1, fontSize: 14, lineHeight: 19 },
  value: { flexShrink: 0, textAlign: 'right', lineHeight: 19 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  says: { borderRadius: 999, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  saysText: { fontSize: 12, fontWeight: '700' },
  plain: { fontSize: 14, lineHeight: 20 },
  top3: { borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  factDot: { marginTop: 5 },
  bold: { fontWeight: '700' },
  note: { fontSize: 13, lineHeight: 18 },
  footnote: { fontSize: 12, lineHeight: 17 },
});
