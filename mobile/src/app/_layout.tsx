/**
 * The root layout: wraps every screen in the app.
 *
 * - Loads the two fonts (Space Grotesk for headings, DM Mono for numbers).
 * - <ProfileProvider> / <FeedbackProvider> make the profile and PM feedback
 *   available everywhere.
 * - <Stack.Protected> shows a group of screens only when its `guard` is true.
 *   No profile → only the intro/setup exists; with a profile → only the app.
 *   When the guard flips (finish setup / reset), Expo Router moves you automatically.
 * - The native splash screen stays up until the fonts AND the saved profile are
 *   ready, so nothing flashes on screen first.
 */
import { DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { CloseButton } from '../components/ui';
import { FeedbackProvider } from '../feedback/FeedbackContext';
import { ProfileProvider, useProfile } from '../profile/ProfileContext';
import { fonts, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync(); // runs once, when this file is first loaded

export default function RootLayout() {
  return (
    <ProfileProvider>
      <FeedbackProvider>
        <RootNavigator />
      </FeedbackProvider>
    </ProfileProvider>
  );
}

function RootNavigator() {
  const { status, profile } = useProfile();
  const scheme = useColorScheme();
  const theme = useTheme();
  // useFonts loads the font files bundled in the npm packages. If loading fails
  // we carry on with the system font rather than leaving the user on a splash.
  const [fontsLoaded, fontError] = useFonts({ SpaceGrotesk_700Bold, DMMono_500Medium });
  const ready = status === 'ready' && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (fontError) console.warn('Fonts failed to load; using the system font.', fontError);
  }, [fontError]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null; // the splash screen is still covering this

  // Give the navigation bars and backgrounds our palette.
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      border: theme.hairline,
      primary: theme.accent,
    },
  };
  const headerTitleStyle = { fontFamily: fonts.display, fontSize: 18 };

  return (
    <ThemeProvider value={navTheme}>
      <Stack screenOptions={{ headerTitleStyle, headerShadowVisible: false }}>
        <Stack.Protected guard={profile !== null}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="profile"
            options={{
              presentation: 'modal',
              title: 'Profile',
              // An explicit ✕ to close, instead of relying on swipe-down or a back arrow.
              headerRight: () => <CloseButton />,
              headerLeft: () => null, // no back arrow as well: the ✕ is the one way out
              headerBackVisible: false,
            }}
          />
          <Stack.Screen name="month/[asOf]/index" options={{ title: 'Rebalance' }} />
          <Stack.Screen name="month/[asOf]/[ticker]" options={{ title: '' }} />
          <Stack.Screen
            name="feedback/[asOf]/[ticker]"
            options={{ presentation: 'modal', title: 'Your feedback' }}
          />
        </Stack.Protected>

        <Stack.Protected guard={profile === null}>
          {/* intro → name → role; see src/app/welcome/_layout.tsx */}
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
