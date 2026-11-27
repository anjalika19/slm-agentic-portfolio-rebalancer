/**
 * Setup step 2: your role. Finishing saves the profile; the Stack.Protected
 * guards in the root layout then move you into the app automatically.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RolePicker } from '../../components/RolePicker';
import { PrimaryButton, StepHeader } from '../../components/ui';
import type { Role } from '../../profile/profile';
import { useProfile } from '../../profile/ProfileContext';
import { display, spacing, useTheme } from '../../theme';

export default function RoleStep() {
  const theme = useTheme();
  const { name } = useLocalSearchParams<{ name?: string }>();
  const { signIn } = useProfile();
  const [role, setRole] = useState<Role | null>(null);
  const [saving, setSaving] = useState(false);

  async function finish() {
    if (!role) return;
    if (!name) {
      router.replace('/welcome/name'); // e.g. opened directly without step 1
      return;
    }
    setSaving(true);
    try {
      await signIn(name, role);
    } catch (error) {
      setSaving(false);
      Alert.alert('Could not save your profile', String(error));
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <StepHeader step={2} total={2} />
        <Text style={display(30, theme.text)}>
          {name ? `Nice to meet you, ${name}.` : 'Almost there.'} What&apos;s your role?
        </Text>
        <RolePicker value={role} onChange={setRole} />
        <Text style={[styles.hint, { color: theme.muted }]}>You can switch any time in Profile.</Text>
        <PrimaryButton title="Start" onPress={finish} disabled={!role} busy={saving} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.xl, paddingTop: spacing.md, gap: spacing.lg },
  hint: { fontSize: 13 },
});
