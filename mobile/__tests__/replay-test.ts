/** src/debate/replay.ts, checked against real debates (June V: 1 round; May CAT: 3 rounds + moderator). */
import { getMonth } from '../src/data/repository';
import type { Debate } from '../src/data/types';
import { firstSentence, messagesToShow, positionsGoingIn } from '../src/debate/replay';

let juneV: Debate;
let mayCat: Debate;

beforeAll(async () => {
  juneV = (await getMonth('2024-06-30')).stocks.V.debate!;
  mayCat = (await getMonth('2024-05-31')).stocks.CAT.debate!;
});

it('cuts an opening to its first sentence without breaking on decimals', () => {
  expect(firstSentence('V is an avoid on price evidence. cma loading +0.63 (t = 1.8).')).toBe(
    'V is an avoid on price evidence.',
  );
  expect(firstSentence('VIX 15.1 is calm. Next.')).toBe('VIX 15.1 is calm.');
  expect(firstSentence('No full stop here')).toBe('No full stop here');
});

it('shows openings only in round 1, replies in every round', () => {
  expect(messagesToShow(juneV, 0).filter((m) => m.kind === 'opening')).toHaveLength(4);
  expect(messagesToShow(juneV, 0).filter((m) => m.kind === 'reply')).toHaveLength(8);
  for (const r of [1, 2]) {
    const msgs = messagesToShow(mayCat, r);
    expect(msgs.length).toBeGreaterThan(0);
    expect(msgs.every((m) => m.kind === 'reply')).toBe(true);
  }
});

it('takes positions going into a round from the previous round', () => {
  expect(positionsGoingIn(juneV, 0)).toEqual({
    quant: 'short', fundamental: 'neutral', sentiment: 'neutral', economist: 'long',
  });
  const intoRound2 = positionsGoingIn(mayCat, 1);
  for (const [agent, pos] of Object.entries(mayCat.rounds[0].positions_after)) {
    expect(intoRound2[agent as keyof typeof intoRound2]).toBe(pos!.direction);
  }
});

it('ends May CAT with the moderator keeping the committed view', () => {
  expect(mayCat.rounds).toHaveLength(3);
  expect(mayCat.moderator).toMatchObject({ kind: 'kept', direction: 'long' });
});
