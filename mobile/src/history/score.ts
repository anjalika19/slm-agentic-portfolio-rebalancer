/**
 * "Were we right?" wording for History and past months (FR-13 to FR-16).
 * Pure functions, unit-tested in __tests__/score-test.ts.
 *
 * Reminder (PRD 9.4): the agents reasoned over a SIMULATED market and are scored
 * against REAL prices, so these results illustrate the feature; they are not a
 * track record.
 */
import type { StockSummary } from '../data/types';
import type { Role } from '../profile/profile';

/**
 * The chance of getting at least `k` of `n` calls right by pure guessing
 * (a fair coin per call): P(X ≥ k) for X ~ Binomial(n, 0.5).
 */
export function chanceByGuessing(n: number, k: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let total = 0;
  let ways = 1; // C(n, 0)
  for (let i = 0; i <= n; i++) {
    if (i >= k) total += ways;
    ways = (ways * (n - i)) / (i + 1); // C(n, i+1) from C(n, i)
  }
  return total / 2 ** n;
}

/** 0.237 → "about 1 time in 4"; 0.6 → "more often than not". */
export function chancePhrase(p: number): string {
  if (p >= 0.5) return 'more often than not';
  if (p <= 0) return 'never';
  return `about 1 time in ${Math.round(1 / p)}`;
}

const pct = (v: number) => `${(Math.abs(v) * 100).toFixed(1)}%`;
const signed = (v: number) => `${v >= 0 ? '+' : '−'}${pct(v)}`;

export interface OutcomeLine {
  mark: '✓' | '✗' | '–';
  tone: 'right' | 'wrong' | 'none';
  text: string;
}

/**
 * One line under a stock on a past month (approved: words for owners, numbers for PMs).
 * Buy more is right if the stock beat the 6-stock average; Trim if it lagged (O2).
 */
export function outcomeLine(stock: StockSummary, role: Role): OutcomeLine | null {
  const o = stock.outcome;
  if (!o) return null; // data built without prices

  if (o.result === null) {
    return role === 'pm'
      ? { mark: '–', tone: 'none', text: `Real return ${signed(o.real_return)} · vs avg ${signed(o.vs_average)} · Hold, not scored` }
      : { mark: '–', tone: 'none', text: 'Hold calls are not scored' };
  }

  const right = o.result === 'right';
  const mark = right ? '✓' : '✗';
  const tone = right ? 'right' : 'wrong';
  if (role === 'pm') {
    return { mark, tone, text: `Real return ${signed(o.real_return)} · vs avg ${signed(o.vs_average)} · ${right ? 'Right' : 'Wrong'}` };
  }
  const beat = o.vs_average > 0;
  const verdict = right ? 'Right' : 'Wrong';
  return { mark, tone, text: `${verdict}: it ${beat ? 'beat' : 'lagged'} the average of the 6 stocks` };
}
