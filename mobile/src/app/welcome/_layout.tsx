/**
 * The setup flow (D15): intro → Step 1 name → Step 2 role.
 * A nested Stack, so the back gesture moves between the steps.
 */
import { Stack } from 'expo-router';

import { useTheme } from '../../theme';

export default function WelcomeLayout() {
  const theme = useTheme();
  return (
    // A plain header (just the back arrow) in the page's own color, without a divider line.
    <Stack
      screenOptions={{
        title: '',
        headerBackTitle: 'Back',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="name" />
      <Stack.Screen name="role" />
    </Stack>
  );
}
