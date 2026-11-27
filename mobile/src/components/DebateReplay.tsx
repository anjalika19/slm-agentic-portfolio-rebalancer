/**
 * The debate, round by round (PMs only; FR-9, O7, D22). Collapsed by default.
 *
 *   - A round stepper (R1 / R2 / R3) shows one round at a time.
 *   - Each round: the moderator's framing, then the agents' messages as a thread.
 *     Round 1 shows the opening statements (first sentence + "Read more");
 *     later rounds show a "positions going in" strip instead of repeating them.
 *     Replies are shown exactly as logged, with "↩ replying to" and stance chips.
 *   - End of round: each agent's vote, the result, and who moved (as logged).
 *   - If no vote passed by the last round, the moderator's ruling card.
 *
 * Reads the month's detail file, so the parent wraps it in <Suspense>.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useIndex, useMonth } from '../data/hooks';
import type { AgentId, DebateMessage, ISODate, Ticker } from '../data/types';
import { firstSentence, messagesToShow, positionsGoingIn, STANCE_LABEL, VOTE_LABEL } from '../debate/replay';
import { plural } from '../format';
import {
  AGENT_COLORS,
  cardStyle,
  DIRECTION_ICON,
  directionColor,
  display,
  mono,
  radius,
  spacing,
  useTheme,
  type Palette,
} from '../theme';

export function DebateReplay({ asOf, ticker }: { asOf: ISODate; ticker: Ticker }) {
  const theme = useTheme();
  const index = useIndex();
  const debate = useMonth(asOf).stocks[ticker].debate;
  const [open, setOpen] = useState(false);
  const [roundIndex, setRoundIndex] = useState(0);

  if (!debate) {
    return (
      <View style={[cardStyle(theme), styles.card]}>
        <Text style={display(17, theme.text)}>The debate</Text>
        <Text style={[styles.body, { color: theme.muted }]}>
          No debate: the agents didn&apos;t split between Buy more and Trim on this stock.
        </Text>
      </View>
    );
  }

  const round = debate.rounds[roundIndex];
  const isLast = roundIndex === debate.rounds.length - 1;
  const names = index.agent_names.standard;
  const going = positionsGoingIn(debate, roundIndex);

  return (
    <View style={[cardStyle(theme), styles.card]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}>
        <View style={styles.flex}>
          <Text style={display(17, theme.text)}>The debate</Text>
          <Text style={mono(11, theme.muted)}>
            {plural(debate.rounds.length, 'ROUND').toUpperCase()}
            {debate.moderator ? ' · MODERATOR DECIDED' : ''}
          </Text>
        </View>
        <Text style={mono(12, theme.accent)}>{open ? 'HIDE' : 'WATCH'}</Text>
      </Pressable>

      {open && (
        <>
          {/* Round stepper */}
          {debate.rounds.length > 1 && (
            <View style={styles.stepper} accessibilityRole="tablist">
              {debate.rounds.map((r, i) => {
                const selected = i === roundIndex;
                return (
                  <Pressable
                    key={r.round}
                    onPress={() => setRoundIndex(i)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    style={[
                      styles.step,
                      selected
                        ? { backgroundColor: theme.text, borderColor: theme.outline }
                        : { backgroundColor: theme.card, borderColor: theme.hairline },
                    ]}>
                    <Text style={mono(12, selected ? theme.background : theme.text)}>R{r.round}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <View>
            <Text style={mono(11, theme.muted)}>ROUND {round.round}</Text>
            <Text style={display(18, theme.text)}>{round.title}</Text>
          </View>

          {round.framing && (
            <View style={[styles.framing, { backgroundColor: theme.noticeBackground }]}>
              <Text style={mono(11, theme.noticeText)}>
                MODERATOR · {round.framing.conflict_type.toUpperCase()} CONFLICT
              </Text>
              <Text style={[styles.body, { color: theme.noticeText }]}>{round.framing.what_will_resolve_this}</Text>
            </View>
          )}

          {roundIndex > 0 && (
            <View style={styles.going}>
              <Text style={mono(11, theme.muted)}>POSITIONS GOING IN</Text>
              <View style={styles.chips}>
                {index.agents.map((a) =>
                  going[a] ? (
                    <View key={a} style={[styles.chip, { backgroundColor: theme.tint[going[a]!] }]}>
                      <View style={[styles.dot, { backgroundColor: AGENT_COLORS[a] }]} />
                      <Text style={[styles.chipText, { color: directionColor(theme, going[a]!) }]}>
                        {names[a]} {DIRECTION_ICON[going[a]!]}
                      </Text>
                    </View>
                  ) : null,
                )}
              </View>
            </View>
          )}

          {messagesToShow(debate, roundIndex).map((m, i) => (
            <Message key={`${m.agent}-${m.kind}-${i}`} message={m} names={names} theme={theme} />
          ))}

          {/* End of round: votes, result, who moved (as logged). */}
          <View style={[styles.endCard, { borderColor: theme.outline }]}>
            <Text style={mono(11, theme.muted)}>VOTE ON {DIRECTION_ICON[round.candidate.direction]}{' '}
              {index.labels[round.candidate.direction].toUpperCase()}</Text>
            <View style={styles.chips}>
              {index.agents.map((a) => {
                const v = round.votes[a];
                if (!v) return null;
                const bg = v.vote === 'accept' ? theme.tint.long : v.vote === 'reject' ? theme.tint.short : theme.noticeBackground;
                const fg = v.vote === 'accept' ? theme.long : v.vote === 'reject' ? theme.short : theme.noticeText;
                return (
                  <View key={a} style={[styles.chip, { backgroundColor: bg }]}>
                    <View style={[styles.dot, { backgroundColor: AGENT_COLORS[a] }]} />
                    <Text style={[styles.chipText, { color: fg }]}>
                      {names[a]}: {VOTE_LABEL[v.vote]}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={display(15, round.result.resolved ? theme.long : theme.short)}>
              {round.result.accepts} of {round.result.eligible} accepted ({round.result.threshold} needed) ·{' '}
              {round.result.resolved ? 'passed ✓' : 'no agreement'}
            </Text>

            <Text style={[mono(11, theme.muted), styles.gapAbove]}>WHO MOVED (AS LOGGED)</Text>
            {index.agents.map((a) =>
              (round.changed_minds[a] ?? []).map((note, i) => (
                <Text key={`${a}-${i}`} style={[styles.small, { color: theme.text }]}>
                  <Text style={styles.bold}>{names[a]}:</Text> {note}
                </Text>
              )),
            )}
            {round.dissent_note && (
              <Text style={[styles.small, { color: theme.muted }]}>{round.dissent_note}</Text>
            )}
          </View>

          {isLast && debate.moderator && (
            <View style={[styles.moderator, { backgroundColor: theme.tint[debate.moderator.direction] }]}>
              <Text style={mono(11, directionColor(theme, debate.moderator.direction))}>
                MODERATOR {debate.moderator.kind === 'kept' ? 'KEPT' : 'RULED'}{' '}
                {DIRECTION_ICON[debate.moderator.direction]} {index.labels[debate.moderator.direction].toUpperCase()}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>{debate.moderator.reason}</Text>
            </View>
          )}

          {!isLast && (
            <Pressable
              onPress={() => setRoundIndex(roundIndex + 1)}
              accessibilityRole="button"
              style={[styles.next, { borderColor: theme.outline }]}>
              <Text style={display(15, theme.text)}>Next: round {round.round + 1} →</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

/** One chat message: an opening statement or a reply. */
function Message({
  message: m,
  names,
  theme,
}: {
  message: DebateMessage;
  names: Record<AgentId, string>;
  theme: Palette;
}) {
  const [expanded, setExpanded] = useState(false);
  const opening = m.kind === 'opening';
  const short = opening ? firstSentence(m.text) : m.text;
  const canExpand = opening && short.length < m.text.length;
  const stanceBg = m.stance === 'agree' ? theme.tint.long : m.stance === 'disagree' ? theme.tint.short : theme.noticeBackground;
  const stanceFg = m.stance === 'agree' ? theme.long : m.stance === 'disagree' ? theme.short : theme.noticeText;

  return (
    <View style={[styles.bubble, { backgroundColor: theme.background }]}>
      <View style={styles.bubbleHeader}>
        <View style={[styles.dot, { backgroundColor: AGENT_COLORS[m.agent] }]} />
        <Text style={display(14, theme.text)}>{names[m.agent]}</Text>
        {opening && m.direction && (
          <View style={[styles.chip, styles.tight, { backgroundColor: theme.tint[m.direction] }]}>
            <Text style={[styles.chipText, { color: directionColor(theme, m.direction) }]}>
              {DIRECTION_ICON[m.direction]} opens
            </Text>
          </View>
        )}
        {m.responding_to && (
          <Text style={mono(11, theme.muted)}>↩ {names[m.responding_to].toUpperCase()}</Text>
        )}
        {m.stance && (
          <View style={[styles.chip, styles.tight, { backgroundColor: stanceBg }]}>
            <Text style={[styles.chipText, { color: stanceFg }]}>{STANCE_LABEL[m.stance]}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.body, { color: theme.text }]}>{expanded ? m.text : short}</Text>
      {canExpand && (
        <Pressable onPress={() => setExpanded(!expanded)} accessibilityRole="button" hitSlop={8}>
          <Text style={mono(11, theme.accent)}>{expanded ? 'SHOW LESS' : 'READ MORE'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  stepper: { flexDirection: 'row', gap: spacing.sm },
  step: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: spacing.lg, paddingVertical: 6 },
  framing: { borderRadius: radius.md, padding: spacing.md, gap: 4 },
  going: { gap: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  tight: { paddingVertical: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bubble: { borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  bold: { fontWeight: '700' },
  endCard: { borderWidth: 1.5, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  gapAbove: { marginTop: spacing.xs },
  moderator: { borderRadius: radius.md, padding: spacing.md, gap: 4 },
  next: { borderWidth: 1.5, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
});
