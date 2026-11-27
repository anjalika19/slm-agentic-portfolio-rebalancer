/**
 * PM only (D16): "Do you agree with Trim?" on a stock's screen.
 *   Agree    → saved immediately.
 *   Disagree → opens the feedback form (what you'd do instead, who you trust, a note).
 * Once answered, shows the verdict with Change / Remove.
 */
import { router } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { useIndex } from '../data/hooks';
import type { Direction, ISODate, Label, Ticker } from '../data/types';
import { makeAgree, verdictLine } from '../feedback/feedback';
import { useFeedback } from '../feedback/FeedbackContext';
import { cardStyle, DIRECTION_ICON, directionColor, display, mono, spacing, useTheme } from '../theme';
import { SecondaryButton } from './ui';

export function YourCall({
  asOf,
  ticker,
  direction,
  label,
}: {
  asOf: ISODate;
  ticker: Ticker;
  direction: Direction;
  label: Label;
}) {
  const theme = useTheme();
  const index = useIndex();
  const { get, save, remove } = useFeedback();
  const current = get(asOf, ticker);

  const openForm = () => router.push({ pathname: '/feedback/[asOf]/[ticker]', params: { asOf, ticker } });
  const onError = (e: unknown) => Alert.alert('Could not save your feedback', String(e));

  return (
    <View style={[cardStyle(theme), styles.card]}>
      <Text style={mono(12, theme.muted)}>YOUR CALL</Text>

      {!current ? (
        <>
          <Text style={display(19, theme.text)}>
            Do you agree with{' '}
            <Text style={{ color: directionColor(theme, direction) }}>
              {DIRECTION_ICON[direction]} {label}
            </Text>
            ?
          </Text>
          <View style={styles.buttons}>
            <SecondaryButton title="Agree" onPress={() => save(makeAgree(asOf, ticker, label)).catch(onError)} />
            <SecondaryButton title="Disagree" onPress={openForm} />
          </View>
        </>
      ) : (
        <>
          <View style={[styles.verdict, { backgroundColor: theme.noticeBackground }]}>
            <Text style={[styles.verdictText, { color: theme.noticeText }]}>
              {verdictLine(current, index.labels, index.agent_names.standard)}
            </Text>
          </View>
          {current.note ? (
            <Text style={[styles.note, { color: theme.muted }]}>&ldquo;{current.note}&rdquo;</Text>
          ) : null}
          <View style={styles.buttons}>
            <SecondaryButton title="Change" onPress={openForm} />
            <SecondaryButton title="Remove" onPress={() => remove(asOf, ticker).catch(onError)} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.md },
  buttons: { flexDirection: 'row', gap: spacing.md },
  verdict: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 6 },
  verdictText: { fontSize: 14, fontWeight: '700' },
  note: { fontSize: 14, fontStyle: 'italic' },
});
