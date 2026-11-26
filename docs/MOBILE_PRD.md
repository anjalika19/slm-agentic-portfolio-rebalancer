# PRD: Agentic Rebalancer, Mobile (Expo / React Native)

**Status:** Approved v1.0 (O1–O9 approved 2026-11-26)
**Date:** 2026-11-26
**Owner:** Vani Gupta

> **How to read this.** D1–D13 were chosen during scoping. Items tagged **[O1]**–**[O9]** were proposals and were all approved as proposed. They're listed in [Approved decisions](#approved-decisions-o1o9) at the end.

---

## Decided during scoping

| # | Decision | Choice |
|---|---|---|
| D1 | Portfolio math | **No optimizer, no Black-Litterman.** The app only uses the agent debate. |
| D2 | Recommendation format | **Action labels only** (e.g. Buy more / Hold / Trim). No weights or percentages. |
| D3 | Scope | **This month's rebalance + a History tab**, with a "were we right?" check against real prices. |
| D4 | Real prices | **Precomputed with yfinance** by a script, bundled with the app. Live fetching is future work. |
| D5 | Data source | **The full 6-month backtest run** (`examples/backtest_example_2024-01-31_2024-06-30.json`, 1.1 MB, 6 full monthly debates). |
| D6 | Data loading | **Split into a small index + one lazily-loaded file per month.** Keep all the data; load only what's on screen. |
| D7 | Login | **Local profile, no password.** Name + user type, saved on the device. |
| D8 | User types | **Portfolio owner, Portfolio manager, Learner.** Each gets a customized experience. The PM also sees agent evidence: quant (momentum etc.), fundamental, sentiment, and the economic regime. |
| D9 | Label source | **`recommended_q` / `recommended_direction`** from the final round's `agent_consensus_candidate` for debated stocks, and the Phase-1 consensus (`agent_consensus_baseline.direction`) for undebated stocks. These are the views the system actually commits to. The app uses the pipeline's own direction fields and **never recomputes direction**, so labels, details and history scoring always agree. |
| D10 | Debates past R3 | **The moderator's ruling is mandatory** when the agents haven't reached consensus after 3 rounds. The label comes from the moderator's committed view, shown as "Decided by moderator". |
| D11 | Portfolio ID | **Initials of the holdings + `user_id`** (e.g. `MMVUCC-7f3a`). A short `user_id` is generated locally when the profile is created and shown in the Profile screen and the This Month header. |
| D12 | Event-based rebalancing | **Future work.** In the full design, a triggering event decides which agent goes first, and the others debate only if they disagree. That logic lives in the backend, so the app keeps the current month-end flow. |
| D13 | Data | **Only the existing example runs.** There are no real (non-mock) model logs. |

---

## 1. Target user

The app has three user types. The user picks one at sign-in and can switch later. They all look at the same underlying data, but each sees it at a different depth.

| User type | Who they are | What they need on a phone | What can wait |
|---|---|---|---|
| **Portfolio owner** | Has money in the 6-stock portfolio. Not a quant. Opens the app once a month when the rebalance lands. | "What's changing, and in plain words, why?" Confidence that the call wasn't arbitrary. | Agent confidence numbers, votes, raw evidence. |
| **Portfolio manager (PM)** | Oversees the agents and is accountable for the recommendation. Wants to sanity-check the reasoning before trusting it. | Contested and unresolved names first. Each agent's stance and the **evidence behind it**: quant (momentum/returns, volatility, factor exposure, ranks), fundamental (ratios, sector percentile ranks), sentiment (news tone, article count, analyst up/downgrades, headlines), economist (macro regime). Vote tallies. Track record. | Long-form explanations of how debate works. |
| **Learner** | Curious about how a multi-agent debate actually reaches a decision (a student, a new analyst, or someone reviewing the project). | What each round is for, and why an agent changed its mind. What the guards do (sycophancy, self-reference, protected dissent). Why the Economist debates too: it keeps the macro picture (cycle, rates, tariffs) in the argument so the others can't ignore it. The moderator's mandatory call after R3. All explained in context. | Dense evidence tables. |

## 2. Problem

The project's web UI is a **research cockpit**. It shows the debate floor, BL views and P/Q/Ω matrices, weights against 1/N, the validator, agent inputs and backtests. That suits a laptop and a researcher. On a phone, and for someone who isn't the researcher, it falls short in three ways:

1. **The answer is buried.** Someone who wants to know "what should change in my portfolio this month?" has to read past optimizer output to get to it.
2. **The best explanation is too big.** The debate is the most trustworthy "why" the system has. But one month is 90–250 events across up to 3 rounds and 4 agents, which nobody will read on a 6-inch screen.
3. **There's no feedback loop.** Nothing in the UI tells a non-researcher whether past calls turned out right. Without that, there's no reason to trust this month's call.

## 3. Proposed solution

An Expo (React Native) app that turns each monthly debate into a **short, glanceable recommendation**, with the debate one tap away as the "why", and a history that checks past calls against **real** prices.

**Core flow**

```
Welcome (name + user type)
   └─► This Month ── tap a stock ──► Stock detail
   │      action label per stock          • action + one-line why
   │      [PM] contested/unresolved first  • debate replay, round by round
   │      [PM] economic regime banner      • [PM] evidence panels (quant / fundamental / sentiment)
   │                                       • [Learner] inline explanations of each round & guard
   └─► History
          list of past months ── tap ──► that month (same screens as above)
          "were we right?" scorecard from real yfinance prices
   └─► Profile: switch user type, reset
```

**How the debate becomes a recommendation (D2)**

Each stock ends the month with one committed **direction** (D9). The app reads it, never recomputes it:
- **Debated stocks:** `recommended_direction` from the final round's `agent_consensus_candidate`. This is the direction of `recommended_q`.
- **Stocks the agents agreed on from the start:** the Phase-1 consensus, `agent_consensus_baseline.direction`.
- **Debates not resolved after R3:** the moderator's mandatory ruling (D10). In the example data it appears as a `moderator_skipped` event with a `retained_direction`, because no long-short conflict remained by the end of R3.

The direction maps to an action label. The wording is **[O1]**:

| Committed direction | Label | Extra badge |
|---|---|---|
| long | **Buy more** | |
| neutral | **Hold** | |
| short | **Trim** | |
| any, set by the moderator after R3 | (as above) | "Decided by moderator" |

**Where the debate leaned (PM view).** Each consensus candidate also records what the debate concluded *before* it was anchored to the prior view (`unanchored_calibrated_q`). The system only moves a view as far as its track record allows (`debate_update_alpha`). The example runs have no calibration history, so that weight is 0 and every committed view equals Phase 1. When the debate leaned another way, the PM sees a line such as "Debate leaned Long. Kept Trim: no calibration history yet." Example: June 2024, V. The label itself never changes.

**"Were we right?" (D3, D4)**

Each monthly run has a holding period: rebalance date → next month-end. For example, the 2024-06-30 rebalance holds until 2024-07-31. A script uses yfinance once to fetch real prices for the 6 tickers over 2024-01-31 → 2024-07-31 and bundles them with the app. Each label is then scored against what actually happened. The scoring rule is **[O2]**.

## 4. Goals

**Product goals**
- G1. A portfolio owner can see this month's action for **every stock within ~5 seconds** of opening the app, with no scrolling past the first screen.
- G2. Any debated stock's full debate is reachable in **≤ 2 taps** from home.
- G3. Each user type sees a **visibly different** home and stock detail, not just a different color.
- G4. History shows a **hit rate against real prices** for every past month.

**Technical goals**
- G5. Works **fully offline**, with no backend and no network needed at runtime.
- G6. **Fast cold start:** only the small index loads at startup. Month files load on demand, with a visible loading state.
- G7. Runs in **Expo Go** on a real iPhone/Android phone (no custom native build needed).
- G8. Code is readable and explained as it's written, since the developer is learning Expo.

**Non-goals:** producing real investment advice, matching the optimizer's actual weights, and evaluating the research question (small vs large models).

## 5. Functional and technical requirements

### 5.1 Functional requirements

**Onboarding and profile**
- FR-1. On first launch, show a welcome screen: enter a name and pick a user type (Owner / PM / Learner), each with a one-line description.
- FR-2. Save the profile on the device. Later launches skip the welcome screen.
- FR-3. Profile screen: show name, user type and **portfolio ID** (`MMVUCC-<user_id>`, D11). Allow **switch user type** (takes effect immediately) and **reset** (clears the profile and returns to welcome; a new `user_id` is generated next time).

**This Month (home)**
- FR-4. Show the latest rebalance date. Which month counts as "this month" is **[O3]**.
- FR-5. List all 6 stocks with ticker, company/sector, and action label.
- FR-6. Per user type:
  - *Owner:* one-line plain-language reason under each stock.
  - *PM:* sorted so **moderator-decided → debated → agreed**. Each row shows the number of rounds, the final vote tally, and a marker when the debate leaned differently from the committed view. An **economic regime banner** at the top (rate environment, risk regime, cycle).
  - *Learner:* a short "how this month's decision was made" card at the top: 4 agents → which stocks were contested → debate → labels.
- FR-7. Show a clear **demo-data notice**: the run used mock agents and a synthetic market, and this is not investment advice. Exact wording to be agreed.

**Stock detail**
- FR-8. Header: ticker, action label, and the one-line why.
- FR-9. **Debate replay** for debated stocks, grouped by round. Each message shows the agent, their direction, who they're replying to (e.g. "↩ Fundamental"), and their stance (agree / partial / disagree). The end of each round shows the vote result and who changed their mind. If R3 ends without consensus, the replay ends with a **moderator ruling card** giving the committed direction and the moderator's stated reason. The replay format is **[O7]**.
- FR-10. Non-debated stocks: show each agent's Phase-1 view and the note "Agents agreed — no debate needed."
- FR-11. *PM only:* **evidence panels** per stock, collapsible:
  - **Quant:** trailing returns/momentum (3M excess vs benchmark, 12M), volatility, max drawdown, key factor loadings, cross-sectional ranks.
  - **Fundamental:** raw ratios (ROE, EPS growth, P/E, …) and sector percentile ranks.
  - **Sentiment:** article count, average factual and subjective sentiment, analyst upgrades/downgrades, top headlines.
  - **Economist:** macro regime and the sector stance for this stock's sector.
  - Plus each agent's confidence, the validator's hallucination rate (cited numbers traced back to inputs), and the "debate leaned X" line (§3).
- FR-12. *Learner only:* inline explainer cards on:
  - What each round is for: R1 share facts, R2 take a forward position, R3 break the tie.
  - Why an agent moved: the sycophancy guard means changing direction requires citing a new fact.
  - **Protected dissent:** the system deliberately keeps a well-supported minority view alive, based on how fresh its data is, so agents don't simply fall into conformity.
  - What a vote threshold means (3 of 4).
  - Why the Economist debates too.
  - That the moderator must rule if R3 ends without consensus.

**History**
- FR-13. List all 6 monthly rebalances, newest first. Each row shows the date, the labels at a glance, and that month's **hit rate** against real prices.
- FR-14. Tapping a month opens the same This Month and Stock detail screens for that month.
- FR-15. A **scorecard** per month: each stock's label vs its real return over the holding period, marked right or wrong (rule per O2), plus the overall hit rate across all months.
- FR-16. Label the price source on screen: "Real prices from Yahoo Finance via yfinance, fetched <date>."

### 5.2 Technical requirements

- TR-1. **Framework:** Expo (latest stable SDK at setup time), React Native, **Expo Router** for navigation (file-based routes, built into the default template). TypeScript vs JavaScript is **[O8]**.
- TR-2. **Location:** a new folder in this repo. The proposal is `mobile/` **[O4]**. The existing Python project and web UI are not changed.
- TR-3. **Data build script (Python):** `scripts/mobile/build_mobile_data.py` reads the backtest JSON and writes:
  - an index file, and
  - one file per month.

  All per-stock derivations (final direction, label, one-line why, debate threads grouped by round, evidence summaries) happen **in the script, not on the phone**. The phone only renders. Raw events are kept in the month files, so no data is lost (D6).
- TR-4. **Price script (Python):** `scripts/mobile/fetch_prices.py` uses yfinance to fetch month-end prices for the 6 tickers and writes `prices.json`. It runs once and its output is committed. yfinance becomes a dev-only dependency.
- TR-5. **Lazy loading:** the app reads data through a small data layer in `mobile/src/data/`: `getIndex()` and `getMonth(date)` (`repository.ts`), plus the hooks `useIndex()`, `useMonth(date)` and `useMonthSummary(date)` (`hooks.ts`).
  - Each function returns a Promise, so screens are written as if they call an API, and a real backend could replace it later without touching the screens.
  - Month files load only when first opened. The **Promise itself** is cached per month, so repeat requests return the same object, which React's `use()` requires.
  - The loading mechanism is **[O6]**. The table of month files, `month-loaders.generated.ts`, is **generated by the build script**, never hand-edited.
  - Hooks use **React 19 `use()` + `<Suspense>`** (approved). Screens read data directly; a parent `<Suspense fallback>` shows loading, and an error boundary shows failures.
  - There is **no `getPrices()`** (approved). Real-price results are already in `index.json`, and `prices.json` stays in the repo as the record of the fetch but isn't bundled.
  - A `schema_version` check makes the app fail loudly if the data and the app disagree.
- TR-5a. **Quality checks** (all must pass before work is called done, per `mobile/AGENTS.md`):
  - `npm test` runs Jest with the `jest-expo` preset. Tests live in `mobile/__tests__/`, never in `src/app/`.
    - The caching tests cover laziness, promise identity, unknown months and schema mismatch.
    - The data-integrity tests check the label mapping, that key numbers support the call, the scorecards, and that each month file agrees with the index.
  - `npm run typecheck` runs `tsc --noEmit`.
  - `npm run lint` runs ESLint with `eslint-config-expo`.
  - Jest runs with `"watchman": false`, so tests don't depend on a machine's watchman install.
- TR-6. **Profile storage:** `@react-native-async-storage/async-storage` (key-value storage on the device).
- TR-7. **State:** the profile is shared through a React Context. There's no global state library; the app is small enough not to need one.
- TR-8. **Lists:** use `FlatList` for long lists (debate messages, history) so only visible rows render.
- TR-9. **Compatibility:** only libraries that run in Expo Go. Test on one iOS or Android phone via Expo Go, plus the iOS simulator or Android emulator if available.
- TR-10. **Performance target:** first screen interactive in ≤ 2 s on a mid-range phone. Opening a month file shows a loading state and renders in ≤ 500 ms.

## 6. In scope / out of scope

**In scope**
- Local profile with 3 user types and per-type customization
- This Month: action labels + why
- Stock detail: debate replay, PM evidence panels, Learner explainers
- History of 6 months + "were we right?" scorecard from precomputed real prices
- The two Python build scripts (data split, price fetch)
- Offline-first data layer with lazy month loading
- A short README for running the app

**Out of scope (this version)**
- Black-Litterman views, P/Q/Ω, optimizer, portfolio weights, weights vs 1/N
- Backtest equity curves and baseline comparisons (equal-weight, max-Sharpe, risk-parity)
- Running models, starting a live rebalance, or streaming a debate in real time
- The Gemma vs Gemini factorial results
- Real authentication or accounts; user types are views, not permissions
- **Live price fetching** (future work, see §9)
- Push notifications, multiple portfolios, editing or approving the recommendation
- App Store / Play Store release builds

**Future work:**
- **Event-based rebalancing (D12).** Rebalance when a triggering event happens (e.g. an earnings surprise, a rate decision, a news shock), not only at month-end. The agent that owns that event goes first, and a debate opens only if the others disagree. The app would show a feed of events and the rebalances they caused. This needs the backend to support it first.
- Live price refresh from Yahoo's chart endpoint, with the bundled file as a fallback.
- A real API serving the same `getIndex`/`getMonth` shapes. A push notification when a new rebalance lands. An Owner "approve this rebalance" action.

## 7. Database additions / modifications

The existing project has **no database**: run logs are JSON files. **No existing files or schemas are modified.** This version adds three generated JSON data files and one on-device key. Field names below are a proposed shape and may change during implementation.

**7.1 `index.json`**: small, loaded at startup (target < 50 KB; the original 20 KB target was a guess, and the measured size is ~36 KB, kept indented for readability)
```ts
{
  portfolio_initials: "MMVUCC",       // combined with the local user_id in the app (D11)
  universe: ["MSFT","META","V","UNH","CVX","CAT"],
  sectors: { MSFT: "Information Technology", ... },
  any_mock: true,
  months: [{
    as_of: "2024-06-30",
    hold_end: "2024-07-31",
    regime: { rate_environment, risk_regime, cycle },
    stocks: { [ticker]: {
      direction: "long" | "neutral" | "short",   // copied from the pipeline (D9), never recomputed
      direction_source: "phase1_consensus" | "debate_consensus" | "moderator",
      q: number,                 // recommended_q (or Phase-1 q if not debated)
      label: "Buy more" | "Hold" | "Trim",
      debated: boolean,
      rounds: number,            // 0 if not debated
      decided_by_moderator: boolean,
      debate_leaned: "long" | "neutral" | "short" | null,  // from unanchored_calibrated_q; null if same as direction
      final_votes: { accepts: number, eligible: number } | null,
      why: { owner: string,      // short, count-based (owners)
             standard: string }, // full, named agents (PM, Learner)
      key_fact: { agent, name, label, value, display, reads } | null, // a number that supports the call
      outcome: { real_return, vs_average, result } // from real prices (7.3)
    }}
  }]
}
```

**7.2 `months/<as_of>.json`**: one per month, loaded on demand (~120–250 KB each)
```ts
{
  as_of: "2024-06-30",
  debates: { [ticker]: { rounds: [{
    round: 1, purpose: "Share facts",
    framing?: string,                     // moderator framing, if any
    messages: [{ agent, kind, direction, responding_to?, stance?, text }],
    votes: { [agent]: "accept" | "reject" },
    result: { accepts, threshold, resolved },
    changed_minds: string[],              // from round_summary.facts_conceded
    protected_dissent?: boolean           // tiebreak.dissent_protected
  }],
  moderator_ruling?: { direction, q, reason } }},  // only when R3 ended without consensus
  phase1: { [ticker]: { [agent]: { direction, confidence, rationale } } },
  evidence: { [ticker]: { quant: {...}, fundamental: {...}, sentiment: {...}, economist: {...} } },
  validator: { [agent]: { hallucination_rate, n_cited } },
  raw_events: [...]                       // untouched original events (D6: nothing thrown away)
}
```

**7.3 `prices.json`**: from yfinance (~2 KB), written by `scripts/mobile/fetch_prices.py`, run once and committed
```ts
{
  source: "yfinance", yfinance_version: "1.4.1", fetched_at: ISO string,
  field: "adjusted close (auto_adjust=True)",
  rule: "last trading day's close on or before each date",
  month_end: { "2024-03-31": { trading_day: "2024-03-28", close: { MSFT: 411.89, ... } }, ... }
}
```
Returns and scoring are computed in `build_mobile_data.py`, not in the app. The scoring rule is O2: relative to the 6-stock average over the holding month, Hold not scored, and an exact tie counts as neither beat nor lagged. The script adds:
- per stock: `outcome: { real_return, vs_average, result: "right" | "wrong" | null }`;
- per month: `scorecard: { average_return, n_scored, n_right, hit_rate, price_days }`;
- in the index: `scorecard_overall` and `prices` metadata.

First fetch (2026-11-26): **18 of 31 scored calls right (58%)**. That's within coin-flip range for 31 calls (§9, item 5), and the agents saw a synthetic market (§9, item 4).

**7.4 On-device (AsyncStorage)**
| Key | Value |
|---|---|
| `profile` | `{ name: string, role: "owner" \| "pm" \| "learner", user_id: string, created_at: ISO string }` |

The portfolio ID is not stored. It is always computed as `portfolio_initials + "-" + user_id`, so it can never get out of sync.

**7.5 Build rules (approved during implementation, 2026-11-26)**

These are implemented in `scripts/mobile/build_mobile_data.py`:

- **Committed direction** follows `pipeline/phases.py`:
  - no debate → Phase-1 consensus;
  - a debate vote passed → `recommended_direction` of the round whose vote passed;
  - otherwise the moderator (`moderator_final_decision`, else `moderator_skipped`'s kept view).

  This is checked against the pipeline's own `final_view` stock q (34 of 36 stock-months can be compared, and all match).
- **"Debate leaned"** comes from that candidate's `unanchored_calibrated_q`, using the run's own `VIEW_SPREAD_FLOOR`.
- **Why line** is a template built from agent stances plus one key number:
  - Owners get a short, count-based version. Owners see plain role names: Price-trend analyst, Company-finances analyst, News analyst, Economist.
  - The key number must *support* the label: bullish for Buy more, bearish for Trim. Ambiguous metrics (volatility, factor betas, macro) are never used. Hold gets no number.
  - Fundamental values are sector percentile ranks (1.0 = best). For P/E, a higher percentile means cheaper.
- **Truncated text:** debate openings, cut at 300 characters in the logs, are restored from the agent's full Phase-1 rationale when the prefix matches (96/96).
- **Evidence:** each agent's input package for a stock is copied as-is.
- **Outputs** are committed. The script uses only Python's standard library and raises an error on any failed check.

## 8. UI considerations

- **Navigation:** bottom tabs for **This Month** and **History**. Profile sits behind an avatar button in the header. Stock detail pushes onto the stack. **[O5]**
- **Thumb-first:** primary actions and tabs in the bottom half. Rows are at least 44 pt tall.
- **Action labels never rely on color alone:** each label has an icon and text (e.g. ▲ Buy more, ● Hold, ▼ Trim). This matters for color-blind users.
- **Consistent agent identity with the web debate floor:** Quant blue `#3B6FD8`, Fundamental green `#1F8F62`, Sentiment orange `#E07B2C`, Economist purple `#6D4FC9`. Reusing the web UI's agent avatars (as SVG) is a nice-to-have.
- **Debate on a small screen:** the web uses an office scene with desks. On a phone, a vertical thread reads more naturally, with a "↩ replying to X" chip and a round stepper (R1 / R2 / R3) at the top. **[O7]**
- **Progressive disclosure for the PM:** evidence panels are collapsed by default, so the PM view isn't a wall of numbers.
- **Learner explainers** are dismissible, so they don't get in the way after the first read.
- **Loading and empty states:** a skeleton while a month file loads, and a clear message for non-debated stocks.
- **Honesty badges**, matching the web UI's `used_mock` flag: a "Demo data — mock agents, synthetic market" notice and a "Not investment advice" line.
- **System light/dark mode and Dynamic Type** (respect the user's font size).

## 9. Tradeoffs, limitations, concerns

1. **The debate text is templated, and these runs are all we have.** The example runs used deterministic mock agents (`used_mock=true`), so messages are formulaic. No real model logs exist (D13). The build script should still be written so a real run could be dropped in later.
2. **In this data, the debate never changes a label.** With no calibration history, `debate_update_alpha` is 0, so every committed view equals Phase 1. The app is honest about this: the label follows the committed view (D9), and the PM view shows where the debate leaned. A reviewer could reasonably ask "what is the debate for, then?" The answer is that the system deliberately doesn't trust the debate until its views have a track record. That should be stated plainly in the app and the README.
3. **The moderator never actively rules in the example data.** Both debates that reached the end of R3 (May 2024 CAT, Sep 2024 UNH) end with `moderator_skipped`: by then no long-short conflict remained, so the last committed view was kept. The moderator ruling card (FR-9) will show that case. The case where the moderator actually picks a side can only be tested with made-up data.
4. **"Were we right?" mixes two worlds: synthetic inputs, real outcomes.** The agents reasoned over a **synthetic market** (`provider: fixture`: real tickers, made-up prices, news and fundamentals). We score their calls against **real** yfinance prices. Measured on 2026-11-26, the two worlds are essentially unrelated:
   - **Price levels don't match.** On 2024-06-30 the synthetic MSFT price was $130.5 (real: $438.36), UNH $805.4 (real: $483.81) and CVX $411.4 (real: $141.19). Even the "analyst" price in the sentiment package is synthetic: it's labelled `yfinance.Ticker.info (synthetic)` but isn't real.
   - **The trends the agents saw aren't the real trends.** At 2024-06-30 the Quant agent saw a 12-month return of −27% for META and −15% for V. Both actually rose over that period.
   - **Monthly outcomes don't line up.** Synthetic and real holding-month returns have the same sign in **17 of 36** stock-months, which is coin-flip territory. They agree on whether a stock beat the 6-stock average in only **14 of 36**. June→July: synthetic MSFT +17.7% vs real −6.4%; synthetic META +20.4% vs real −5.8%; synthetic UNH +0.6% vs real +13.1%.
   - **The hit rate is a coincidence.** Scored against the synthetic market they actually saw, the calls are **19 of 31** right. Scored against real prices they're **18 of 31**. The totals are close, but the individual right/wrong marks differ a lot, so the real-price 58% says nothing about the agents' skill.

   **What this means for the app:**
   - The scorecard is presented as a **demonstration of the feature**, never as evidence the system works. It always shows a visible caveat ("Agents saw a simulated market; these are real prices").
   - **Evidence panels** (PM) are labelled as the *simulated data the agents saw*. Synthetic price levels are never shown next to real prices, because a $130 MSFT beside a $438 MSFT would look like a bug.
   - The README states the same.
   - With a live-data run (`--provider live`), the inputs and the outcomes would come from the same world, and the scorecard would become a real (if small-sample) evaluation. That needs a live run, which is outside this project's data (D13).
5. **Small sample.** 6 months × 6 stocks = 36 calls. A hit rate over 36 calls is noisy and shouldn't be read as skill.
6. **Labels lose information.** "Buy more" doesn't say how much, and in the real system the optimizer, not the label, sets the tilt. We are deliberately showing a simplification of what the system would do.
7. **"This month" is mid-2024.** The latest run is 2024-06-30, so the app will look dated. We could frame it as "Latest rebalance" rather than "This month" (see O3).
8. **Lazy loading in a bundled app is partly simulated.** With bundled files, all ~1.2 MB still ships inside the app. What we save is parse and memory cost at startup, not download size. A real backend would page over the network. The data layer is shaped so that swap is easy.
9. **The local profile is not security.** Anyone holding the phone can switch user type. That's fine because user types are views, not permissions.
10. **yfinance is unofficial.** It scrapes Yahoo and can change. That's why we precompute and commit the output. Adjusted close vs close changes returns slightly, so we'll use adjusted close and state it.
11. **Three user types roughly triple the UI surface.** To keep this manageable, all three share the same screens and components, and user type only toggles sections on and off. There are no separate screen trees.
12. **"Buy more / Trim" sounds like advice.** The demo disclaimer must be visible, not buried.
13. **Tooling:** this machine has **Node 25**, which is not an LTS release. Expo targets LTS Node (20/22/24), so we may need to switch versions during setup.
14. **Expo Go limits libraries** to those in the Expo SDK. That's fine for this scope, but anything outside it would need a development build.

---

## Approved decisions (O1–O9)

All approved as proposed on 2026-11-26. The alternatives are kept for the record.

| # | Decision | Approved | Alternatives considered |
|---|---|---|---|
| **O1** | Label wording (which field sets the label is already decided, D9/D10) | long → **Buy more**, neutral → **Hold**, short → **Trim**, plus a "Decided by moderator" badge when relevant | Different wording (e.g. Increase / Keep / Reduce, or Overweight / Neutral / Underweight for the PM only). |
| **O2** | How "were we right?" is scored | **Relative to the 6-stock average** over the holding month. Buy more is right if the stock beat the average; Trim is right if it lagged. Hold isn't scored ("—"). This fits a long-only portfolio, where tilts are relative. | **Absolute:** Buy more is right if the stock went up. Hold is right if the move was within ±X%. |
| **O3** | Which run is "this month" | **2024-06-30** (latest), headed "Latest rebalance · Jun 2024". Note: June's debates all resolved in round 1, though V shows "debate leaned Long". The richest month is May (CAT went 3 rounds and ended with the moderator). | Feature May as the showcase. Or label today's month with the June data. |
| **O4** | Where the app lives | **`mobile/`** in this repo, next to `ui/` | A separate repository. |
| **O5** | Navigation | **2 bottom tabs** (This Month, History) + profile in header | 3 tabs including Profile. |
| **O6** | Lazy-load mechanism | Each month file sits behind its own `require()`, called only inside `getMonth()`. The bundler evaluates a JSON module only on first `require` (cheap with the Hermes engine). Simple, works in Expo Go. | Ship month files as assets and read them from disk with `expo-file-system` / `expo-asset`. Truly loaded on demand, but more moving parts. |
| **O7** | Debate replay format | **Chat-style thread grouped by round**, with a round stepper and reply chips | A mini "debate floor" (agents in a 2×2 grid, the speaking agent highlighted), closer to the web UI but harder on a small screen. |
| **O8** | Language | **TypeScript** (Expo's default template). The types double as documentation of the data shapes, which helps when reading unfamiliar code. | Plain JavaScript (less syntax to learn up front). |
| **O9** | Demo-data notice wording and placement | A thin persistent banner on This Month + a line in Profile | A one-time modal on first launch. |
