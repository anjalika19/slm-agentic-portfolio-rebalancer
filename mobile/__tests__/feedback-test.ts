/** src/feedback/feedback.ts: the PM's agree / disagree feedback (D16). */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearAllFeedback,
  FEEDBACK_KEY,
  feedbackKey,
  feedbackList,
  loadFeedback,
  makeAgree,
  makeDisagree,
  NOTE_MAX,
  parseFeedback,
  storeFeedback,
  verdictLine,
} from '../src/feedback/feedback';

const LABELS = { long: 'Buy more', neutral: 'Hold', short: 'Trim' } as const;
const NAMES = { economist: 'Economist', quant: 'Quant', fundamental: 'Fundamental', sentiment: 'Sentiment' };

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('builds an agreement and a disagreement', () => {
  const a = makeAgree('2024-06-30', 'V', 'Trim');
  expect(a).toMatchObject({ verdict: 'agree', preferred: null, trusted_agent: null, label_at_time: 'Trim' });

  const d = makeDisagree('2024-06-30', 'V', 'Trim', {
    preferred: 'long',
    trusted_agent: 'economist',
    note: '  ' + 'x'.repeat(NOTE_MAX + 50) + '  ',
  });
  expect(d).toMatchObject({ verdict: 'disagree', preferred: 'long', trusted_agent: 'economist' });
  expect(d.note).toHaveLength(NOTE_MAX); // trimmed and capped
});

it('round-trips through storage and clears', async () => {
  const a = makeAgree('2024-06-30', 'V', 'Trim');
  await storeFeedback({ [feedbackKey(a.as_of, a.ticker)]: a });
  await expect(loadFeedback()).resolves.toEqual({ '2024-06-30/V': a });
  await clearAllFeedback();
  await expect(loadFeedback()).resolves.toEqual({});
});

it('drops damaged or inconsistent entries instead of crashing', async () => {
  const good = makeAgree('2024-06-30', 'V', 'Trim');
  const noPreference = { ...makeAgree('2024-06-30', 'CAT', 'Hold'), verdict: 'disagree' };
  const wrongKey = makeAgree('2024-05-31', 'MSFT', 'Trim');
  await AsyncStorage.setItem(
    FEEDBACK_KEY,
    JSON.stringify({ '2024-06-30/V': good, '2024-06-30/CAT': noPreference, 'oops': wrongKey }),
  );
  await expect(loadFeedback()).resolves.toEqual({ '2024-06-30/V': good });
  expect(parseFeedback('{not json')).toEqual({});
});

it('summarises a verdict in one line', () => {
  expect(verdictLine(makeAgree('2024-06-30', 'V', 'Trim'), LABELS, NAMES)).toBe('✓ You agreed with Trim');
  const d = makeDisagree('2024-06-30', 'V', 'Trim', { preferred: 'long', trusted_agent: 'quant', note: '' });
  expect(verdictLine(d, LABELS, NAMES)).toBe("✗ You'd Buy more · trust Quant");
  const noAgent = makeDisagree('2024-06-30', 'V', 'Trim', { preferred: 'neutral', trusted_agent: null, note: '' });
  expect(verdictLine(noAgent, LABELS, NAMES)).toBe("✗ You'd Hold");
});

it('lists feedback newest first', () => {
  const older = { ...makeAgree('2024-05-31', 'V', 'Trim'), updated_at: '2026-01-01T00:00:00Z' };
  const newer = { ...makeAgree('2024-06-30', 'V', 'Trim'), updated_at: '2026-02-01T00:00:00Z' };
  expect(feedbackList({ a: older, b: newer }).map((f) => f.as_of)).toEqual(['2024-06-30', '2024-05-31']);
});
