/**
 * The two bottom tabs (O5): This Month and History, with the profile button in
 * each tab's header. "(tabs)" is a route group: the parentheses keep it out of
 * the URL, so This Month lives at "/".
 *
 * Tabs come from 'expo-router/js-tabs'; in SDK 58 the old
 * `import { Tabs } from 'expo-router'` is deprecated.
 */
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text } from 'react-native';

import { fonts, spacing, useTheme } from '../../theme';

function ProfileButton() {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push('/profile')}
      accessibilityRole="button"
      accessibilityLabel="Profile"
      hitSlop={12}
      style={{ marginRight: spacing.lg }}>
      <SymbolView
        name="person.crop.circle"
        size={26}
        tintColor={theme.text}
        fallback={<Text style={{ color: theme.text, fontSize: 15 }}>Profile</Text>}
      />
    </Pressable>
  );
}

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerRight: () => <ProfileButton />,
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 18 },
        headerShadowVisible: false,
        // An inked top edge on the tab bar, matching the card outlines.
        tabBarStyle: { backgroundColor: theme.card, borderTopWidth: 1.5, borderTopColor: theme.outline },
        tabBarLabelStyle: { fontFamily: fonts.mono, fontSize: 11 },
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.muted,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'This Month',
          tabBarIcon: ({ color, size }) => (
            <SymbolView name="calendar" size={size} tintColor={color} fallback={<Text style={{ color }}>◷</Text>} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name="clock.arrow.circlepath"
              size={size}
              tintColor={color}
              fallback={<Text style={{ color }}>↺</Text>}
            />
          ),
        }}
      />
    </Tabs>
  );
}
