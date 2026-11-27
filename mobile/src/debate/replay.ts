/**
 * Helpers for the PM's debate replay (FR-9, O7, D22). Pure functions, unit-tested
 * in __tests__/replay-test.ts. Message text itself is always shown as logged.
 */
import type { AgentId, Debate, DebateMessage, Direction } from '../data/types';

/** "V is an avoid on price-statistical evidence. cma loading…" → "V is an avoid on price-statistical evidence." */
export function firstSentence(text: string): string {
  const match = text.match(/^.*?[.!?](?=\s|$)/);
  return match ? match[0] : text;
}

export const STANCE_LABEL: Record<NonNullable<DebateMessage['stance']>, string> = {
  agree: 'Agrees',
  partial: 'Partly agrees',
  disagree: 'Disagrees',
};

export const VOTE_LABEL = { accept: 'Accept', adjust: 'Adjust', reject: 'Reject' } as const;

/**
 * Each agent's direction going into round `roundIndex` (0-based):
 * round 1 → their opening statements; later rounds → where the previous round left them.
 * Used instead of repeating the same long openings every round (approved).
 */
export function positionsGoingIn(debate: Debate, roundIndex: number): Partial<Record<AgentId, Direction>> {
  const out: Partial<Record<AgentId, Direction>> = {};
  if (roundIndex === 0) {
    for (const m of debate.rounds[0].messages) {
      if (m.kind === 'opening' && m.direction) out[m.agent] = m.direction;
    }
    return out;
  }
  const previous = debate.rounds[roundIndex - 1].positions_after;
  for (const [agent, pos] of Object.entries(previous)) {
    if (pos) out[agent as AgentId] = pos.direction;
  }
  return out;
}

/** The messages to show for a round: openings only in round 1, replies always. */
export function messagesToShow(debate: Debate, roundIndex: number): DebateMessage[] {
  const all = debate.rounds[roundIndex].messages;
  return roundIndex === 0 ? all : all.filter((m) => m.kind === 'reply');
}
