/** Small building blocks shared by several screens. */
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { display, mono, radius, spacing, useTheme } from '../theme';

/** The main call-to-action: marigold, ink outline, hard shadow that "presses in". */
export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  busy = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const theme = useTheme();
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.button,
          borderColor: theme.outline,
          opacity: off ? 0.45 : 1,
          // Pressing moves the button into its shadow, like a physical key.
          boxShadow: pressed || off ? 'none' : `2px 2px 0 ${theme.shadow}`,
          transform: [{ translateX: pressed ? 2 : 0 }, { translateY: pressed ? 2 : 0 }],
        },
      ]}>
      {busy ? (
        <ActivityIndicator color={theme.buttonText} />
      ) : (
        <Text style={display(17, theme.buttonText)}>{title}</Text>
      )}
    </Pressable>
  );
}

/** A quieter outlined button, e.g. Agree / Disagree. */
export function SecondaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.secondary,
        { borderColor: theme.outline, backgroundColor: pressed ? theme.background : theme.card },
      ]}>
      <Text style={display(15, theme.text)}>{title}</Text>
    </Pressable>
  );
}

/** "DEMO PORTFOLIO": the app is running on the bundled example portfolio. */
export function DemoBadge() {
  const theme = useTheme();
  return (
    <View
      style={[styles.badge, { backgroundColor: theme.noticeBackground }]}
      accessible
      accessibilityLabel="Using the demo portfolio">
      <View style={[styles.badgeDot, { backgroundColor: theme.noticeText }]} />
      <Text style={mono(11, theme.noticeText)}>DEMO PORTFOLIO</Text>
    </View>
  );
}

/** "STEP 1 OF 2" with progress bars, for the setup screens. */
export function StepHeader({ step, total }: { step: number; total: number }) {
  const theme = useTheme();
  return (
    <View style={styles.steps} accessible accessibilityLabel={`Step ${step} of ${total}`}>
      <View style={styles.dots}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[styles.dot, { backgroundColor: i < step ? theme.outline : theme.hairline }]}
          />
        ))}
      </View>
      <Text style={mono(12, theme.muted)}>
        STEP {step} OF {total}
      </Text>
    </View>
  );
}

/**
 * An ✕ in the header that closes a modal (e.g. Profile). Goes back if there is
 * somewhere to go back to; otherwise (opened directly by URL) goes home.
 */
export function CloseButton() {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={12}
      style={({ pressed }) => [styles.close, { borderColor: theme.outline, opacity: pressed ? 0.6 : 1 }]}>
      <SymbolView
        name="xmark"
        size={14}
        weight="bold"
        tintColor={theme.text}
        fallback={<Text style={[styles.closeText, { color: theme.text }]}>✕</Text>}
      />
    </Pressable>
  );
}

/** Small uppercase section heading, e.g. "6 STOCKS · 3 DEBATED". */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return <Text style={[mono(12, theme.muted), styles.section]}>{children}</Text>;
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  secondary: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  badgeDot: { width: 7, height: 7, borderRadius: 4 },
  steps: { gap: spacing.sm },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { flex: 1, height: 5, borderRadius: 3 },
  section: { marginTop: spacing.sm },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 15, fontWeight: '700' },
});
