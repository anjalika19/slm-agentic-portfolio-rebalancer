/**
 * Turns one month's data into the cards shown on This Month, per role
 * (PRD FR-5, FR-6). Pure functions, no React, so the rules are unit-tested
 * in __tests__/rows-test.ts.
 *
 *   Owner → the plain-English why + 2-3 supporting facts.
 *   PM    → only the recommendation and how much to move (D20), plus a prompt to
 *           review the evidence; the reasoning lives on the stock's screen.
 */
import type { Direction, IndexFile, Label, MonthSummary, Ticker } from '../data/types';
import { plural } from '../format';
import type { Role } from '../profile/profile';

export interface StockRowModel {
  ticker: Ticker;
  sector: string;
  direction: Direction;
  label: Label;
  /** Owners only: the short plain-language why. */
  why: string | null;
  /** Owners only: 0-3 supporting numbers in plain English. */
  facts: string[];
  /** PMs only: e.g. "Trim by about 2% of the portfolio"; null for Hold. */
  size: string | null;
}

/** PM sort order (FR-6): moderator-decided first, then debated, then agreed. */
function pmRank(s: MonthSummary['stocks'][Ticker]): number {
  if (s.decided_by_moderator) return 0;
  if (s.debated) return 1;
  return 2;
}

/** How a stock was decided, e.g. "Debated 1 round · 3 of 4 agreed" (shown on the PM's stock screen). */
export function decidedByLine(s: MonthSummary['stocks'][Ticker]): string {
  if (s.decided_by_moderator) {
    return `Moderator decided after ${plural(s.rounds, 'round')}`;
  }
  if (s.debated && s.final_votes) {
    const v = s.final_votes;
    return `Debated ${plural(s.rounds, 'round')} · ${v.accepts} of ${v.eligible} agreed`;
  }
  return 'Agents agreed · no debate';
}

/** Shown when the debate leaned a different way than the committed label. */
export function leanedLine(index: IndexFile, s: MonthSummary['stocks'][Ticker]): string | null {
  return s.debate_leaned
    ? `Debate leaned ${index.labels[s.debate_leaned]}; kept ${s.label} (no calibration history yet)`
    : null;
}

export function rowsForRole(index: IndexFile, month: MonthSummary, role: Role): StockRowModel[] {
  const pm = role === 'pm';
  const rows = index.universe.map((ticker): StockRowModel => {
    const s = month.stocks[ticker];
    return {
      ticker,
      sector: index.sectors[ticker],
      direction: s.direction,
      label: s.label,
      why: pm ? null : s.why.owner,
      facts: pm ? [] : s.key_facts.map((f) => f.plain ?? f.display),
      size: pm ? (s.size?.text ?? null) : null,
    };
  });

  if (!pm) return rows; // portfolio order for owners

  // Array.prototype.sort is stable, so ties keep portfolio order.
  return [...rows].sort((a, b) => pmRank(month.stocks[a.ticker]) - pmRank(month.stocks[b.ticker]));
}
