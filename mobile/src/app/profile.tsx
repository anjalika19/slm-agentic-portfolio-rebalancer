/**
 * Profile (FR-3), opened as a modal from the header button. Shows the name and
 * portfolio ID, switches user type (takes effect immediately), lists a PM's
 * feedback (D16), explains the demo data (O9), and resets everything.
 */
import { router } from 'expo-router';
import { Suspense, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DEMO_NOTICE_LONG } from '../components/DemoNotice';
import { Loading } from '../components/Loading';
import { RolePicker } from '../components/RolePicker';
import { SectionLabel } from '../components/ui';
import { useIndex } from '../data/hooks';
import { feedbackList, verdictLine } from '../feedback/feedback';
import { useFeedback } from '../feedback/FeedbackContext';
import { monthLabel } from '../format';
import { portfolioId, ROLES, type Role } from '../profile/profile';
import { useProfile, useSignedInProfile } from '../profile/ProfileContext';
import { cardStyle, display, mono, radius, spacing, useTheme } from '../theme';

export { ErrorBoundary } from 'expo-router';

export default function ProfileScreen() {
  return (
    <Suspense fallback={<Loading />}>
      <ProfileContent />
    </Suspense>
  );
}

function ProfileContent() {
  const theme = useTheme();
  const index = useIndex();
  const profile = useSignedInProfile();
  const { setRole, signOut } = useProfile();
  const feedback = useFeedback();
  const entries = feedbackList(feedback.all);
  const [switched, setSwitched] = useState(false);

  function switchRole(role: Role) {
    if (role === profile.role) return;
    setRole(role)
      .then(() => setSwitched(true))
      .catch((e) => Alert.alert('Could not switch', String(e)));
  }

  function confirmReset() {
    Alert.alert(
      'Reset profile?',
      "This clears your name, role and feedback on this device. You'll start again at the beginning.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await feedback.clearAll(); // feedback belongs to this profile
            await signOut(); // flips the guards: back to the intro screen
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content}>
      {/* Switching role comes first: it's the common action, and it never needs a reset. */}
      <SectionLabel>SWITCH ROLE</SectionLabel>
      <Text style={[styles.body, { color: theme.muted }]}>
        Tap to switch. Your name and feedback stay as they are.
      </Text>
      <RolePicker value={profile.role} onChange={switchRole} />
      {switched && (
        <View style={[styles.switched, { backgroundColor: theme.tint.long }]}>
          <Text style={[styles.switchedText, { color: theme.long }]}>
            ✓ You&apos;re now viewing as a {ROLES[profile.role].title.toLowerCase()}.
          </Text>
        </View>
      )}

      <View style={[cardStyle(theme), styles.card, styles.gapAbove]}>
        <Text style={[display(28, theme.text), styles.name]}>{profile.name}</Text>
        <Text style={mono(11, theme.muted)}>PORTFOLIO ID</Text>
        <Text selectable style={mono(13, theme.text)}>
          {portfolioId(index.portfolio_initials, profile)}
        </Text>
      </View>

      {profile.role === 'pm' && (
        <>
          <SectionLabel>YOUR FEEDBACK · {entries.length}</SectionLabel>
          {entries.length === 0 ? (
            <Text style={[styles.body, { color: theme.muted }]}>
              Open any stock and tell us whether you agree with the recommendation.
            </Text>
          ) : (
            entries.map((f) => (
              <Pressable
                key={`${f.as_of}/${f.ticker}`}
                onPress={() =>
                  router.push({ pathname: '/month/[asOf]/[ticker]', params: { asOf: f.as_of, ticker: f.ticker } })
                }
                accessibilityRole="button"
                style={[cardStyle(theme), styles.card]}>
                <Text style={display(17, theme.text)}>
                  {f.ticker} · {monthLabel(f.as_of)}
                </Text>
                <Text style={[styles.body, { color: theme.text }]}>
                  {verdictLine(f, index.labels, index.agent_names.standard)}
                </Text>
                {f.note ? (
                  <Text style={[styles.body, { color: theme.muted }]} numberOfLines={2}>
                    &ldquo;{f.note}&rdquo;
                  </Text>
                ) : null}
              </Pressable>
            ))
          )}
        </>
      )}

      <SectionLabel>ABOUT THIS DATA</SectionLabel>
      <View style={[styles.card, styles.notice, { backgroundColor: theme.noticeBackground }]}>
        <Text style={[styles.body, { color: theme.noticeText }]}>{DEMO_NOTICE_LONG}</Text>
      </View>

      <SectionLabel>START OVER</SectionLabel>
      <Text style={[styles.body, { color: theme.muted }]}>
        Only needed to start from scratch: this deletes your name, role and feedback on this device. To
        change role, use Switch role above instead.
      </Text>
      <Pressable onPress={confirmReset} accessibilityRole="button" style={[styles.reset, { borderColor: theme.short }]}>
        <Text style={display(16, theme.short)}>Reset profile</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  card: { padding: spacing.lg, gap: 4 },
  notice: { borderRadius: radius.lg },
  name: { marginBottom: spacing.sm },
  body: { fontSize: 14, lineHeight: 20 },
  gapAbove: { marginTop: spacing.md },
  switched: { borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  switchedText: { fontSize: 14, fontWeight: '700' },
  reset: { borderWidth: 1.5, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
});
