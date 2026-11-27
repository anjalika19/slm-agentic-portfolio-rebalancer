/**
 * "How it works" (D14: replaces the Learner user type; available to everyone).
 * Collapsed to one line by default; tap to read how this month was decided,
 * using this month's real numbers.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { MonthSummary } from '../data/types';
import { display, mono, radius, spacing, useTheme } from '../theme';

export function HowItWorks({ month, total }: { month: MonthSummary; total: number }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  const r = month.regime;
  const steps = [
    `The Economist reads the macro picture first (rates ${r.rate_environment}, risk ${r.risk_regime}, ` +
      `cycle ${r.cycle.replace('_', ' ')}) and shares it with the other three agents.`,
    'Each agent (Quant, Fundamental, Sentiment and the Economist) gives every stock a view: Buy more, Hold or Trim.',
    `Where agents split between Buy more and Trim (${month.n_debated} of ${total} stocks this month), ` +
      'they debate for up to 3 rounds. A view passes when 3 of the 4 agents accept it.',
    'If no vote passes, the moderator must decide. Stocks the agents agreed on keep their shared view.',
  ];

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.hairline }]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}>
        <Text style={[display(15, theme.text), styles.title]}>How the agents decided this month</Text>
        <Text style={mono(12, theme.accent)}>{open ? 'HIDE' : 'SHOW'}</Text>
      </Pressable>
      {open &&
        steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={[styles.number, { backgroundColor: theme.noticeBackground }]}>
              <Text style={mono(12, theme.noticeText)}>{i + 1}</Text>
            </View>
            <Text style={[styles.text, { color: theme.text }]}>{step}</Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.5, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  title: { flex: 1 },
  step: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  number: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, fontSize: 14, lineHeight: 20 },
});
