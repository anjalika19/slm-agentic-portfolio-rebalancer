/**
 * PM feedback on a recommendation (D16): "Do you agree with Trim?"
 * Agree, or Disagree + what you'd do instead + which agent you trust most + a note.
 *
 * Saved on the device only (AsyncStorage key "feedback"). In a real system this
 * would be sent to the backend, where it could feed the calibration that decides
 * how much to trust the debate (PRD 9.2). Plain functions, unit-tested.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AgentId, Direction, ISODate, Label, Ticker } from '../data/types';

export const FEEDBACK_KEY = 'feedback';
export const NOTE_MAX = 500;

export interface Feedback {
  as_of: ISODate;
  ticker: Ticker;
  /** The label the PM was responding to, kept in case the data is rebuilt later. */
  label_at_time: Label;
  verdict: 'agree' | 'disagree';
  /** Disagree only: what the PM would do instead. */
  preferred: Direction | null;
  /** Disagree only, optional: the agent the PM trusts most on this stock. */
  trusted_agent: AgentId | null;
  note: string;
  updated_at: string; // ISO timestamp
}

/** All feedback, keyed "2024-06-30/V". */
export type FeedbackMap = Record<string, Feedback>;

export function feedbackKey(asOf: ISODate, ticker: Ticker): string {
  return `${asOf}/${ticker}`;
}

const DIRECTIONS: Direction[] = ['long', 'neutral', 'short'];
const AGENTS: AgentId[] = ['economist', 'quant', 'fundamental', 'sentiment'];

function isFeedback(f: unknown): f is Feedback {
  const x = f as Feedback;
  return (
    typeof x?.as_of === 'string' &&
    typeof x.ticker === 'string' &&
    typeof x.label_at_time === 'string' &&
    (x.verdict === 'agree' || x.verdict === 'disagree') &&
    (x.preferred === null || DIRECTIONS.includes(x.preferred)) &&
    (x.trusted_agent === null || AGENTS.includes(x.trusted_agent)) &&
    typeof x.note === 'string' &&
    typeof x.updated_at === 'string' &&
    // A disagreement must say what you'd do instead.
    (x.verdict === 'agree' || x.preferred !== null)
  );
}

/** Read stored feedback, dropping any entry that doesn't look right. */
export function parseFeedback(raw: string | null): FeedbackMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    const out: FeedbackMap = {};
    for (const [key, value] of Object.entries(parsed ?? {})) {
      if (isFeedback(value) && key === feedbackKey(value.as_of, value.ticker)) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function makeAgree(asOf: ISODate, ticker: Ticker, label: Label): Feedback {
  return {
    as_of: asOf, ticker, label_at_time: label, verdict: 'agree',
    preferred: null, trusted_agent: null, note: '', updated_at: new Date().toISOString(),
  };
}

export function makeDisagree(
  asOf: ISODate,
  ticker: Ticker,
  label: Label,
  answer: { preferred: Direction; trusted_agent: AgentId | null; note: string },
): Feedback {
  return {
    as_of: asOf, ticker, label_at_time: label, verdict: 'disagree',
    preferred: answer.preferred,
    trusted_agent: answer.trusted_agent,
    note: answer.note.trim().slice(0, NOTE_MAX),
    updated_at: new Date().toISOString(),
  };
}

export async function loadFeedback(): Promise<FeedbackMap> {
  return parseFeedback(await AsyncStorage.getItem(FEEDBACK_KEY));
}

export async function storeFeedback(all: FeedbackMap): Promise<void> {
  await AsyncStorage.setItem(FEEDBACK_KEY, JSON.stringify(all));
}

export async function clearAllFeedback(): Promise<void> {
  await AsyncStorage.removeItem(FEEDBACK_KEY);
}

/** One-line summary, e.g. "✓ You agreed" or "✗ You'd Buy more · trust Quant". */
export function verdictLine(
  f: Feedback,
  labels: Record<Direction, Label>,
  agentNames: Record<AgentId, string>,
): string {
  if (f.verdict === 'agree') return `✓ You agreed with ${f.label_at_time}`;
  const parts = [`✗ You'd ${labels[f.preferred!]}`];
  if (f.trusted_agent) parts.push(`trust ${agentNames[f.trusted_agent]}`);
  return parts.join(' · ');
}

/** Newest first, for the list in Profile. */
export function feedbackList(all: FeedbackMap): Feedback[] {
  return Object.values(all).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}
