/** src/history/score.ts: the "were we right?" wording and the coin-flip context. */
import { getIndex } from '../src/data/repository';
import type { IndexFile } from '../src/data/types';
import { chanceByGuessing, chancePhrase, outcomeLine } from '../src/history/score';

let index: IndexFile;
beforeAll(async () => {
  index = await getIndex();
});

describe('chanceByGuessing', () => {
  it('matches hand-checked binomial values', () => {
    expect(chanceByGuessing(2, 1)).toBeCloseTo(0.75); // HH, HT, TH of 4
    expect(chanceByGuessing(3, 3)).toBeCloseTo(0.125);
    expect(chanceByGuessing(31, 0)).toBe(1);
    expect(chanceByGuessing(31, 32)).toBe(0);
  });

  it('puts 18 of 31 well within guessing range (about 1 in 4)', () => {
    const p = chanceByGuessing(31, 18);
    expect(p).toBeGreaterThan(0.2);
    expect(p).toBeLessThan(0.3);
    expect(chancePhrase(p)).toBe('about 1 time in 4');
  });

  it('words probabilities sensibly', () => {
    expect(chancePhrase(0.6)).toBe('more often than not');
    expect(chancePhrase(0.1)).toBe('about 1 time in 10');
  });
});

describe('outcomeLine', () => {
  it('gives owners words and PMs numbers, using the real-price results', () => {
    const june = index.months.find((m) => m.as_of === '2024-06-30')!;
    // UNH: Buy more, real +13.1%, beat the average → right.
    expect(outcomeLine(june.stocks.UNH, 'owner')).toEqual({
      mark: '✓', tone: 'right', text: 'Right: it beat the average of the 6 stocks',
    });
    expect(outcomeLine(june.stocks.UNH, 'pm')!.text).toBe('Real return +13.1% · vs avg +11.6% · Right');
    // CVX: Trim, but it beat the average → wrong.
    expect(outcomeLine(june.stocks.CVX, 'owner')).toMatchObject({ mark: '✗', tone: 'wrong' });
    // CAT: Hold → not scored.
    expect(outcomeLine(june.stocks.CAT, 'owner')).toMatchObject({ mark: '–', text: 'Hold calls are not scored' });
  });

  it('agrees with the scorecard for every stock in every month', () => {
    for (const month of index.months) {
      const right = Object.values(month.stocks).filter((s) => outcomeLine(s, 'pm')!.mark === '✓').length;
      expect(right).toBe(month.scorecard!.n_right);
    }
  });
});
