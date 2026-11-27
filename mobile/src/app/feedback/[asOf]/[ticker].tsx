/**
 * The disagree form (D16), opened as a modal from a stock's "Your call" card:
 *   1. What would you do instead?   (required)
 *   2. Which agent do you trust most here?   (optional)
 *   3. Anything else?   (optional note)
 * Saving stores it on the device and closes the modal.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Suspense, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Loading } from '../../../components/Loading';
import { PrimaryButton } from '../../../components/ui';
import { useMonthSummary, useIndex } from '../../../data/hooks';
import type { AgentId, Direction } from '../../../data/types';
import { makeDisagree, NOTE_MAX } from '../../../feedback/feedback';
import { useFeedback } from '../../../feedback/FeedbackContext';
import { AGENT_COLORS, DIRECTION_ICON, directionColor, display, mono, radius, spacing, useTheme } from '../../../theme';

export { ErrorBoundary } from 'expo-router';

export default function FeedbackScreen() {
  const { asOf, ticker } = useLocalSearchParams<{ asOf: string; ticker: string }>();
  return (
    <Suspense fallback={<Loading />}>
      <FeedbackForm asOf={asOf} ticker={ticker} />
    </Suspense>
  );
}

function FeedbackForm({ asOf, ticker }: { asOf: string; ticker: string }) {
  const theme = useTheme();
  const index = useIndex();
  const stock = useMonthSummary(asOf).stocks[ticker];
  if (!stock) throw new Error(`${ticker} is not in the ${asOf} rebalance`);

  const { get, save } = useFeedback();
  const previous = get(asOf, ticker);
  const editing = previous?.verdict === 'disagree' ? previous : null;

  // Start from the earlier answer when changing it.
  const [preferred, setPreferred] = useState<Direction | null>(editing?.preferred ?? null);
  const [trusted, setTrusted] = useState<AgentId | null>(editing?.trusted_agent ?? null);
  const [note, setNote] = useState(editing?.note ?? '');
  const [saving, setSaving] = useState(false);

  // You can only disagree by picking something other than the current label.
  const alternatives = (['long', 'neutral', 'short'] as Direction[]).filter((d) => d !== stock.direction);

  async function onSave() {
    if (!preferred) return;
    setSaving(true);
    try {
      await save(makeDisagree(asOf, ticker, stock.label, { preferred, trusted_agent: trusted, note }));
      router.back();
    } catch (e) {
      setSaving(false);
      Alert.alert('Could not save your feedback', String(e));
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.lead, { color: theme.text }]}>
          The agents said{' '}
          <Text style={{ color: directionColor(theme, stock.direction), fontWeight: '700' }}>
            {DIRECTION_ICON[stock.direction]} {stock.label}
          </Text>{' '}
          on {ticker}. Tell us why you disagree.
        </Text>

        <Text style={display(17, theme.text)}>1. What would you do instead?</Text>
        <View style={styles.chips}>
          {alternatives.map((d) => (
            <Chip
              key={d}
              icon={DIRECTION_ICON[d]}
              text={index.labels[d]}
              color={directionColor(theme, d)}
              selected={preferred === d}
              onPress={() => setPreferred(d)}
            />
          ))}
        </View>

        <Text style={display(17, theme.text)}>
          2. Which agent do you trust most here? <Text style={mono(12, theme.muted)}>OPTIONAL</Text>
        </Text>
        <View style={styles.chips}>
          {index.agents.map((a) => (
            <Chip
              key={a}
              icon="●"
              text={index.agent_names.standard[a]}
              color={AGENT_COLORS[a]}
              selected={trusted === a}
              onPress={() => setTrusted(trusted === a ? null : a)} // tap again to unselect
            />
          ))}
        </View>

        <Text style={display(17, theme.text)}>
          3. Anything else? <Text style={mono(12, theme.muted)}>OPTIONAL</Text>
        </Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="e.g. The earnings beat matters more than the 3-month trend."
          placeholderTextColor={theme.muted}
          multiline
          maxLength={NOTE_MAX}
          style={[styles.note, { color: theme.text, backgroundColor: theme.card, borderColor: theme.outline }]}
          accessibilityLabel="Note"
        />
        <Text style={[mono(11, theme.muted), styles.count]}>
          {note.length}/{NOTE_MAX}
        </Text>

        <PrimaryButton title="Save feedback" onPress={onSave} disabled={!preferred} busy={saving} />
        <Text style={[styles.footnote, { color: theme.muted }]}>
          Saved on this device. In a live system, PM feedback would help decide how much to trust the
          agents&apos; debate in future months.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Chip({
  icon,
  text,
  color,
  selected,
  onPress,
}: {
  icon: string;
  text: string;
  color: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        selected
          ? { borderColor: theme.outline, backgroundColor: theme.card, boxShadow: `2px 2px 0 ${theme.shadow}` }
          : { borderColor: theme.hairline, backgroundColor: theme.card },
      ]}>
      <Text style={[styles.chipText, { color: theme.text }]}>
        {/* The icon keeps its color even when unselected, so agents are recognisable. */}
        <Text style={{ color }}>{icon}</Text> {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  lead: { fontSize: 17, lineHeight: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chipText: { fontSize: 15, fontWeight: '600' },
  note: { borderWidth: 1.5, borderRadius: radius.md, padding: spacing.md, minHeight: 96, fontSize: 15, textAlignVertical: 'top' },
  count: { alignSelf: 'flex-end' },
  footnote: { fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
