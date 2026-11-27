/**
 * Types describing the JSON files written by scripts/mobile/build_mobile_data.py.
 *
 * TypeScript types disappear when the app is built; they only exist so the editor
 * and `npx tsc` can catch mistakes like `stock.lable` or using a string where a
 * number is expected. If the Python script's output changes shape, update these
 * (and SCHEMA_VERSION in repository.ts) together.
 */

// ---------- small shared building blocks ----------

/** The pipeline's direction for a stock. */
export type Direction = 'long' | 'neutral' | 'short';

/** What the app shows instead of a direction (PRD D2 / O1). */
export type Label = 'Buy more' | 'Hold' | 'Trim';

export type AgentId = 'economist' | 'quant' | 'fundamental' | 'sentiment';

/** Ticker symbol, e.g. "MSFT". A plain string, named for readability. */
export type Ticker = string;

/** A date written as "YYYY-MM-DD". */
export type ISODate = string;

/** `Record<K, V>` is TypeScript for "an object whose keys are K and values are V". */
export type ByAgent<V> = Record<AgentId, V>;

export interface Regime {
  rate_environment: string; // e.g. "tightening"
  risk_regime: string; // e.g. "calm"
  cycle: string; // e.g. "expansion"
}

/** One number an agent cited, with a readable label made by the build script. */
export interface CitedValue {
  name: string; // raw metric name, e.g. "excess_ret_3m_vs_benchmark"
  label: string; // readable, e.g. "3-month return vs benchmark"
  value: number;
  display: string; // ready to show, e.g. "3-month return vs benchmark −23.6%"
  reads: 'bullish' | 'bearish' | 'neutral';
  /** Plain English for owners, e.g. "Over the last 3 months, V did 23.6% worse than…". */
  plain: string | null;
  /** PM evidence table: left column, e.g. "ROE, sector rank". */
  table_label: string;
  /** PM evidence table: right column, e.g. "50th pctl" or "−23.6%". */
  value_text: string;
}

/** The key number shown under a stock: a cited value plus who cited it. */
export interface KeyFact extends CitedValue {
  agent: AgentId;
}

// ---------- index.json (loaded at app start) ----------

/** "Were we right?" for one stock, from real yfinance prices (PRD 7.3). */
export interface Outcome {
  real_return: number; // 0.131 means +13.1% over the holding month
  vs_average: number; // the stock's return minus the 6-stock average
  result: 'right' | 'wrong' | null; // null = Hold, not scored
}

export interface Scorecard {
  average_return: number;
  n_scored: number;
  n_right: number;
  hit_rate: number | null;
  price_days: { start: ISODate; end: ISODate };
}

/** Everything the home screen needs about one stock in one month. */
export interface StockSummary {
  direction: Direction;
  q: number;
  confidence: number;
  source: 'phase1_consensus' | 'debate_consensus' | 'moderator';
  moderator_kind?: 'ruled' | 'kept'; // the `?` means "may be missing"
  debated: boolean;
  rounds: number; // 0 if not debated
  decided_by_moderator: boolean;
  debate_leaned: Direction | null; // null when it agrees with `direction`
  final_votes: { accepts: number; eligible: number; threshold: number } | null;
  label: Label;
  why: { owner: string; standard: string };
  /** 0-3 numbers that support the call (none for Hold); owners see their `plain` text. */
  key_facts: KeyFact[];
  /** PM only (D20): illustrative position size from the debate's strength; null for Hold. */
  size: { points: number; text: string } | null;
  outcome?: Outcome; // missing if the data was built with --skip-prices
}

export interface MonthSummary {
  as_of: ISODate; // rebalance date
  hold_end: ISODate; // end of the holding month
  regime: Regime;
  n_debated: number;
  any_mock: boolean;
  scorecard: Scorecard | null;
  stocks: Record<Ticker, StockSummary>;
}

export interface PriceSourceInfo {
  source: string;
  fetched_at: string;
  field: string;
  rule: string;
  note: string;
}

export interface IndexFile {
  schema_version: number;
  generated_from: string;
  portfolio_initials: string; // "MMVUCC"; the app appends the user_id (D11)
  universe: Ticker[];
  sectors: Record<Ticker, string>;
  agents: AgentId[];
  agent_names: { standard: ByAgent<string>; owner: ByAgent<string> };
  round_titles: Record<string, string>; // JSON object keys are always strings: "1", "2", "3"
  labels: Record<Direction, Label>;
  /** How `size` is computed, shown to PMs (it's a rule, not the optimizer). */
  size_rule: string;
  latest: ISODate;
  prices: PriceSourceInfo | null;
  scorecard_overall: { n_scored: number; n_right: number; hit_rate: number | null } | null;
  months: MonthSummary[]; // oldest first
}

// ---------- months/<as_of>.json (loaded when a month is opened) ----------

export interface Phase1View {
  direction: Direction;
  confidence: number;
  rationale: string;
  cited: CitedValue[];
}

export interface DebateMessage {
  agent: AgentId;
  kind: 'opening' | 'reply';
  direction: Direction | null; // set on openings; null on replies
  responding_to: AgentId | null; // who a reply answers
  stance: 'agree' | 'partial' | 'disagree' | null;
  text: string;
  text_restored: boolean; // true if the cut-off opening was restored from Phase 1
}

export interface RoundPosition {
  direction: Direction;
  q: number;
  confidence: number;
  changed_from_opening: boolean;
}

export interface DebateRound {
  round: number;
  title: string;
  framing: {
    conflict_type: string; // e.g. "horizon", "weighting"
    what_will_resolve_this: string;
    sides: { bull?: AgentId[]; bear?: AgentId[] } | null;
  } | null;
  messages: DebateMessage[];
  positions_after: Partial<ByAgent<RoundPosition>>;
  changed_minds: Partial<ByAgent<string[]>>;
  candidate: { direction: Direction; q: number };
  votes: Partial<ByAgent<{ vote: 'accept' | 'adjust' | 'reject'; preferred_direction: Direction }>>;
  result: { accepts: number; threshold: number; eligible: number; resolved: boolean };
  protected_dissent: boolean | null;
  dissent_note: string | null;
}

export interface ModeratorRuling {
  kind: 'ruled' | 'kept';
  direction: Direction;
  q: number;
  reason: string;
  final_directions?: Partial<ByAgent<Direction>>;
}

export interface Debate {
  rounds: DebateRound[];
  moderator: ModeratorRuling | null; // only when no vote passed by the last round
}

/**
 * Each agent's input package for one stock, copied as-is (simulated market data;
 * see PRD 9.4). Only the fields the PM screens use are typed precisely; the rest
 * are typed loosely and can be tightened when those screens are built.
 */
export interface Evidence {
  quant: {
    portfolio_weight: number;
    returns: Record<string, number>; // ret_1m, ret_3m, ret_12m, excess_ret_3m_vs_benchmark, ...
    risk: Record<string, number | null>; // vol_21d, vol_252d, max_drawdown_63d, ...
    factor_model: Record<string, unknown>;
    cross_sectional_ranks: Record<string, number>; // 1 = best of the 6
  };
  fundamental: {
    sector: string;
    raw_ratios: Record<string, number>;
    sector_percentile_ranks: Record<string, number>; // 1.0 = best in sector (P/E: cheapest)
    consensus: Record<string, number>;
  };
  sentiment: {
    avg_factual_sentiment: number;
    avg_subjective_sentiment: number;
    article_count: number;
    event_flags: string[];
    analyst_upgrades: number;
    analyst_downgrades: number;
    news: { title: string; source: string; sentiment_score: number; relevance: number }[];
    analyst: Record<string, unknown>;
  };
  economist: { sector: string; sector_stance: string | null; regime: Regime };
}

/** One plain sentence per agent for owners' "Show the evidence". */
export interface PlainReason {
  direction: Direction;
  label: Label;
  text: string | null;
}

export interface StockDetail {
  phase1: ByAgent<Phase1View>;
  plain_reasons: ByAgent<PlainReason>;
  debate: Debate | null; // null = agents agreed, no debate
  evidence: Evidence;
}

/** One original pipeline event, kept untouched (PRD D6). */
export interface RawEvent {
  seq: number;
  ts: string;
  phase: string;
  type: string;
  round: number | null;
  ticker: Ticker | null;
  agent: string | null;
  payload: Record<string, unknown>;
}

export interface MonthFile {
  schema_version: number;
  as_of: ISODate;
  hold_end: ISODate;
  regime: Regime;
  macro_snapshot: Record<string, number | string | null>;
  stocks: Record<Ticker, StockDetail>;
  validator: Partial<ByAgent<{
    verdict: string;
    hallucination_rate: number;
    n_cited_total: number;
    n_hallucinated: number;
    used_mock: boolean;
  }>>;
  warnings: string[];
  raw_events: RawEvent[];
}
