/**
 * Setup step 1: your name. The name travels to step 2 as a route parameter
 * (/welcome/role?name=Alex), so no shared state is needed between the steps.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton, StepHeader } from '../../components/ui';
import { display, radius, spacing, useTheme } from '../../theme';

export default function NameStep() {
  const theme = useTheme();
  const [name, setName] = useState('');
  const ok = name.trim().length > 0;

  function next() {
    if (ok) router.push({ pathname: '/welcome/role', params: { name: name.trim() } });
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: theme.background }]}>
      {/* Lifts the button above the keyboard on iOS. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          <StepHeader step={1} total={2} />
          <Text style={display(32, theme.text)}>What should we call you?</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={next}
            placeholder="Your name"
            placeholderTextColor={theme.muted}
            autoFocus
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            maxLength={40}
            style={[styles.input, { color: theme.text, backgroundColor: theme.card, borderColor: theme.outline }]}
            accessibilityLabel="Your name"
          />
          <View style={styles.flex} />
          <PrimaryButton title="Continue" onPress={next} disabled={!ok} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { flex: 1, padding: spacing.xl, paddingTop: spacing.md, gap: spacing.lg },
  input: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 14, fontSize: 18 },
});
