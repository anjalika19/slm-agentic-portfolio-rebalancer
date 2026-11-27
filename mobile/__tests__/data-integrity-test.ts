/**
 * Checks on the REAL generated data: index.json and every month file must agree
 * with each other and with the rules approved in docs/MOBILE_PRD.md.
 *
 * If one of these fails after re-running the build script, the data changed
 * shape or broke a rule; fix the script (or the rule, with approval), not the test.
 */
import { availableMonths, getIndex, getMonth } from '../src/data/repository';
import type { IndexFile } from '../src/data/types';

let index: IndexFile;

beforeAll(async () => {
  index = await getIndex();
});

describe('index.json', () => {
  it('has six months, oldest first, with the latest last', () => {
    const dates = index.months.map((m) => m.as_of);
    expect(dates).toHaveLength(6);
    expect([...dates].sort()).toEqual(dates);
    expect(index.latest).toBe(dates[dates.length - 1]);
  });

  it('matches the generated month table exactly', () => {
    expect(availableMonths()).toEqual(index.months.map((m) => m.as_of));
  });

  it('labels every stock in every month, using the approved mapping', () => {
    for (const month of index.months) {
      expect(Object.keys(month.stocks).sort()).toEqual([...index.universe].sort());
      for (const stock of Object.values(month.stocks)) {
        expect(stock.label).toBe(index.labels[stock.direction]);
        expect(stock.why.owner.length).toBeGreaterThan(0);
        expect(stock.why.standard.length).toBeGreaterThan(0);
      }
    }
  });

  it('gives owners 0-3 supporting numbers in plain English, and none for Hold', () => {
    for (const month of index.months) {
      for (const stock of Object.values(month.stocks)) {
        expect(stock.key_facts.length).toBeLessThanOrEqual(3);
        if (stock.direction === 'neutral') expect(stock.key_facts).toHaveLength(0);
        for (const fact of stock.key_facts) {
          expect(fact.reads).toBe(stock.direction === 'long' ? 'bullish' : 'bearish');
          expect(fact.plain).toBeTruthy();
        }
      }
    }
  });

  it('gives every Buy more / Trim a position size in its direction, and Hold none (D20)', () => {
    for (const month of index.months) {
      for (const stock of Object.values(month.stocks)) {
        if (stock.direction === 'neutral') {
          expect(stock.size).toBeNull();
        } else {
          expect(stock.size!.points).toBeGreaterThanOrEqual(0.5);
          expect(stock.size!.points).toBeLessThanOrEqual(3);
          expect(stock.size!.text.startsWith(stock.direction === 'long' ? 'Buy' : 'Trim')).toBe(true);
        }
      }
    }
  });

  it('scores every Buy more / Trim and never a Hold, and the scorecards add up', () => {
    let scored = 0;
    let right = 0;
    for (const month of index.months) {
      const stocks = Object.values(month.stocks);
      for (const s of stocks) {
        expect(s.outcome).toBeDefined();
        expect(s.outcome!.result === null).toBe(s.direction === 'neutral');
      }
      const monthScored = stocks.filter((s) => s.outcome!.result !== null).length;
      const monthRight = stocks.filter((s) => s.outcome!.result === 'right').length;
      expect(month.scorecard).toMatchObject({ n_scored: monthScored, n_right: monthRight });
      scored += monthScored;
      right += monthRight;
    }
    expect(index.scorecard_overall).toMatchObject({ n_scored: scored, n_right: right });
  });
});

describe('month files', () => {
  it.each(availableMonths())('%s agrees with its summary in index.json', async (asOf) => {
    const month = await getMonth(asOf);
    const summary = index.months.find((m) => m.as_of === asOf)!;

    expect(month.as_of).toBe(asOf);
    expect(month.hold_end).toBe(summary.hold_end);
    expect(Object.keys(month.validator).sort()).toEqual([...index.agents].sort());

    for (const [ticker, s] of Object.entries(summary.stocks)) {
      const detail = month.stocks[ticker];
      expect(Object.keys(detail.phase1).sort()).toEqual([...index.agents].sort());
      // Every agent gets a plain-English sentence for owners.
      for (const agent of index.agents) expect(detail.plain_reasons[agent].text).toBeTruthy();

      // A debate thread exists exactly when the summary says the stock was debated.
      expect(detail.debate !== null).toBe(s.debated);
      if (detail.debate) {
        expect(detail.debate.rounds).toHaveLength(s.rounds);
        expect(detail.debate.moderator !== null).toBe(s.decided_by_moderator);
      }
    }
  });
});
