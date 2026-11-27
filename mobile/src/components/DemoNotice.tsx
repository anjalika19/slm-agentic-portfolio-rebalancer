/**
 * The demo-data notice (PRD FR-7, O9; wording approved). A soft banner on
 * This Month that links to the longer explanation in Profile.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { radius, spacing, useTheme } from '../theme';

export const DEMO_NOTICE_SHORT = 'Demo data · simulated market, mock agents · not investment advice';

export const DEMO_NOTICE_LONG =
  'The agents in this app reasoned over a simulated market with deterministic mock models. ' +
  'Results against real prices are an illustration, not a track record. ' +
  'Nothing here is investment advice.';

export function DemoNotice() {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push('/profile')}
      style={[styles.banner, { backgroundColor: theme.noticeBackground }]}
      accessibilityRole="link"
      accessibilityHint="Opens Profile with more about this data">
      <Text style={[styles.text, { color: theme.noticeText }]}>{DEMO_NOTICE_SHORT} ›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  text: { fontSize: 12, fontWeight: '700' },
});
