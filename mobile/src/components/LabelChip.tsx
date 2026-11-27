/**
 * The action label (▲ Buy more / ● Hold / ▼ Trim): a borderless tinted pill.
 * Icon + text + color, so the meaning never relies on color alone (PRD 8).
 */
import { StyleSheet, Text, View } from 'react-native';

import type { Direction, Label } from '../data/types';
import { DIRECTION_ICON, directionColor, spacing, useTheme } from '../theme';

export function LabelChip({ direction, label }: { direction: Direction; label: Label }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.chip, { backgroundColor: theme.tint[direction] }]}
      accessible
      accessibilityLabel={`Recommendation: ${label}`}>
      <Text style={[styles.text, { color: directionColor(theme, direction) }]}>
        {DIRECTION_ICON[direction]} {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 5 },
  text: { fontSize: 14, fontWeight: '700' },
});
