/** Choose a role: used in setup (FR-1) and in Profile to switch (FR-3). */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ROLE_ORDER, ROLES, type Role } from '../profile/profile';
import { cardStyle, display, radius, spacing, useTheme } from '../theme';

export function RolePicker({ value, onChange }: { value: Role | null; onChange: (role: Role) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {ROLE_ORDER.map((role) => {
        const selected = role === value;
        return (
          <Pressable
            key={role}
            onPress={() => onChange(role)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            // Selected = the full card look (outline + hard shadow); others stay quiet.
            style={[
              styles.option,
              selected
                ? cardStyle(theme)
                : { backgroundColor: theme.card, borderWidth: 1.5, borderColor: theme.hairline },
            ]}>
            <View style={[styles.radio, { borderColor: selected ? theme.outline : theme.muted }]}>
              {selected && <View style={[styles.dot, { backgroundColor: theme.button }]} />}
            </View>
            <View style={styles.texts}>
              <Text style={display(17, theme.text)}>{ROLES[role].title}</Text>
              <Text style={[styles.description, { color: theme.muted }]}>{ROLES[role].description}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.lg, padding: spacing.lg },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  texts: { flex: 1, gap: 4 },
  description: { fontSize: 14, lineHeight: 20 },
});
