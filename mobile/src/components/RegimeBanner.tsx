/** PM only (FR-6): the Economist's macro regime for the month, shown at the top. */
import { StyleSheet, Text, View } from 'react-native';

import type { Regime } from '../data/types';
import { capitalize } from '../format';
import { AGENT_COLORS, cardStyle, display, mono, spacing, useTheme } from '../theme';

export function RegimeBanner({ regime }: { regime: Regime }) {
  const theme = useTheme();
  const items = [
    ['RATES', regime.rate_environment],
    ['RISK', regime.risk_regime],
    ['CYCLE', regime.cycle.replace('_', ' ')],
  ];
  return (
    <View style={[cardStyle(theme), styles.box]}>
      <View style={styles.titleRow}>
        <View style={[styles.dot, { backgroundColor: AGENT_COLORS.economist }]} />
        <Text style={mono(12, theme.muted)}>ECONOMIST · MACRO REGIME</Text>
      </View>
      <View style={styles.row}>
        {items.map(([name, value]) => (
          <View key={name} style={styles.item}>
            <Text style={mono(11, theme.muted)}>{name}</Text>
            <Text style={display(17, theme.text)}>{capitalize(value)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: spacing.md, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  item: { flex: 1, gap: 2 },
});
