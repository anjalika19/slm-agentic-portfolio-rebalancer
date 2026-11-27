/**
 * src/month/rows.ts: what each role sees on This Month (FR-5, FR-6, D20),
 * checked against the real data.
 */
import { getIndex } from '../src/data/repository';
import type { IndexFile, MonthSummary } from '../src/data/types';
import { decidedByLine, leanedLine, rowsForRole } from '../src/month/rows';

let index: IndexFile;
let june: MonthSummary;
let may: MonthSummary;

beforeAll(async () => {
  index = await getIndex();
  june = index.months.find((m) => m.as_of === '2024-06-30')!;
  may = index.months.find((m) => m.as_of === '2024-05-31')!;
});

it('owners get the short why-line and plain facts, no size, in portfolio order', () => {
  const rows = rowsForRole(index, june, 'owner');
  expect(rows.map((r) => r.ticker)).toEqual(index.universe);
  for (const r of rows) {
    expect(r.why).toBe(june.stocks[r.ticker].why.owner);
    expect(r.facts).toEqual(june.stocks[r.ticker].key_facts.map((f) => f.plain));
    expect(r.size).toBeNull();
  }
});

it('PMs get only the recommendation and how much to move; the reasoning lives on the stock screen', () => {
  const rows = rowsForRole(index, june, 'pm');
  const byTicker = Object.fromEntries(rows.map((r) => [r.ticker, r]));
  expect(byTicker.MSFT.size).toBe('Trim by about 2% of the portfolio');
  expect(byTicker.UNH.size).toBe('Buy about 2.5% more of the portfolio');
  expect(byTicker.CAT.size).toBeNull(); // Hold
  for (const r of rows) {
    expect(r.why).toBeNull();
    expect(r.facts).toEqual([]);
  }
});

it('PMs see moderator-decided, then debated, then agreed stocks', () => {
  // May 2024: CAT was decided by the moderator; META and CVX were debated.
  const order = rowsForRole(index, may, 'pm').map((r) => r.ticker);
  expect(order[0]).toBe('CAT');
  expect(order.slice(1, 3)).toEqual(['META', 'CVX']);
  expect(order.slice(3)).toEqual(['MSFT', 'V', 'UNH']); // agreed, portfolio order kept
});

it('describes each way a stock can be decided', () => {
  expect(decidedByLine(may.stocks.CAT)).toBe('Moderator decided after 3 rounds');
  expect(decidedByLine(june.stocks.CVX)).toBe('Debated 1 round · 4 of 4 agreed');
  expect(decidedByLine(june.stocks.MSFT)).toBe('Agents agreed · no debate');
});

it('says where the debate leaned only when it differs from the label', () => {
  expect(leanedLine(index, june.stocks.V)).toBe('Debate leaned Buy more; kept Trim (no calibration history yet)');
  expect(leanedLine(index, june.stocks.MSFT)).toBeNull();
});
