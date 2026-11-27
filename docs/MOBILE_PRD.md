# PRD: Agentic Rebalancer, Mobile (Expo / React Native)

**Status:** Approved v1.1 (O1–O9 approved 2026-11-26; redesign D14–D22 approved 2026-11-26)
**Date:** 2026-11-26
**Owner:** Vani Gupta

> **How to read this.** D1–D13 were chosen during scoping; D14–D22 came from the redesign and later screens. Items tagged **[O1]**–**[O9]** were proposals and were all approved as proposed. They're listed in [Approved decisions](#approved-decisions-o1o9) at the end.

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
| D8 | User types | *(Learner later dropped, see D14.)* **Portfolio owner, Portfolio manager, Learner.** Each gets a customized experience. The PM also sees agent evidence: quant (momentum etc.), fundamental, sentiment, and the economic regime. |
| D9 | Label source | **`recommended_q` / `recommended_direction`** from the final round's `agent_consensus_candidate` for debated stocks, and the Phase-1 consensus (`agent_consensus_baseline.direction`) for undebated stocks. These are the views the system actually commits to. The app uses the pipeline's own direction fields and **never recomputes direction**, so labels, details and history scoring always agree. |
| D10 | Debates past R3 | **The moderator's ruling is mandatory** when the agents haven't reached consensus after 3 rounds. The label comes from the moderator's committed view, shown as "Decided by moderator". |
| D11 | Portfolio ID | **Initials of the holdings + `user_id`** (e.g. `MMVUCC-7f3a`). A short `user_id` is generated locally when the profile is created and shown in the Profile screen and the This Month header. |
| D12 | Event-based rebalancing | **Future work.** In the full design, a triggering event decides which agent goes first, and the others debate only if they disagree. That logic lives in the backend, so the app keeps the current month-end flow. |
| D13 | Data | **Only the existing example runs.** There are no real (non-mock) model logs. |
| D14 | Learner | **Dropped.** Two user types: Portfolio owner and Portfolio manager. Its explainers became **"How the agents decided this month"**, a collapsed card on This Month for everyone. Why: it overlapped the other two, "learn finance" is a promise the app can't keep, and it cost a third of the UI work (§9.11). |
| D15 | First run | **An intro screen, then two setup steps.** The intro has an illustration built from the web UI's own four agent characters (`ui/app.js`, reused unchanged; Behance art can't be used, it's other artists' copyrighted work), the line "Four AI analysts debate your portfolio every month, then tell you what to do and why.", **Let's get started**, and a **DEMO PORTFOLIO** badge. Then Step 1, your name, and Step 2, your role, with the approved descriptions. |
| D16 | PM feedback | **Per-stock agree / disagree.** On a stock's screen a PM answers "Do you agree with Trim?" Agree is saved at once. Disagree asks what you'd do instead (required), which agent you trust most (optional) and a note (optional). It's saved on the device, shown on the stock's card, and listed in Profile. Reset clears it. |
| D17 | Plain English | **Owners get the why in plain English, backed by 2–3 numbers that support the call** (e.g. "Over the last 3 months, MSFT did 15.9% worse than the stock market as a whole."). PMs keep the numbers. **"Show the evidence" is for both roles:** owners get one plain sentence per agent, and PMs get every number each agent cited, with ✓ on those that support the call. The simulated-market caveat relies on the demo banner. There's no extra text explaining what each label means. Owners' bullets and evidence may repeat each other, and that's accepted. |
| D18 | Index size | **`index.json` target raised to < 80 KB** (66 KB measured), kept readable. The plain sentences are what owners see first, so they belong in the startup file. |
| D19 | Visual design | **"Bold but professional"**, inspired in spirit by neo-brutalist UIs like Lookout, with our own palette, fonts and components (nothing copied). Cream page `#FBF6EC`, white cards with a **1.5px ink outline** (`#1B2238`) and a **2px hard shadow** (no blur), and **borderless tinted label chips** (mint / lavender / blush). **Marigold `#F4B740` only on the main button.** Space Grotesk for headings, DM Mono for numbers and small labels. A matching **dark version**: navy `#141A28` with cream outlines. Arrived at in three rounds: an initial bright direction was "too loud", and a calmer second round was approved. This Month gained a hero header and Buy more / Hold / Trim count tiles. Cards and the main button "press in" to their shadow. |
| D20 | PM view | **The PM's This Month card shows only the recommendation and how much to move**, e.g. "Trim by about 2% of the portfolio". Below it is a **Review the evidence · do you agree?** button that opens the stock with Key evidence already expanded and Your call right below. Once the PM has answered, the button becomes their verdict. The reasoning (the why-line, how it was decided, where the debate leaned) moved to the stock screen. **Size rule:** an illustrative rule from the debate's committed strength (`|q|`). The strongest call in the data counts as 3 points of the portfolio, others scale linearly and round to the nearest 0.5 (0.5–3 points). Hold gets no size. Shown to PMs only, with the rule stated on screen. **The optimizer's weights were considered and rejected:** they move in the label's direction in only 15 of 31 calls (e.g. June "Trim V" while V's weight rose to 17.8%), and D1 excludes the optimizer. **Key evidence** became an aligned table (✓ · metric · value), checked to fit at 320 px. It opens with a highlighted **"Most important evidence for ▼ Trim"** box listing the 2–3 numbers that drove the call (the stock's key facts, with the agent who cited each), then **"Everything the agents cited"** with the ✓ legend stated above the table, not in a footnote. For a Hold, the box says no single number drove the call. **Role switch** moved to the top of Profile ("your name and feedback stay as they are"), and Reset moved to the bottom under "Start over". |
| D21 | History | **Overall score at the top with the honest context next to it**: "18 of 31 calls right · 58%", "the agents saw a simulated market; these are real prices", and "with 31 calls, a coin flip gets 18 or more about 1 time in 4". The odds are computed (binomial), not typed in. Below that sit the price source and the scoring rule (FR-16). **Every rebalance, newest first**, as a card with the month, a "n / m RIGHT" badge and **six ticker chips** marked ✓ right, ✗ wrong or – Hold (not scored). **Opening a month from History shows each card's result**: owners read "Right: it beat the average of the 6 stocks", while PMs read "Real return +13.1% · vs avg +11.6% · Right". The month hero gets "n of m calls right against real prices". This Month (the tab) shows no results. |
| D22 | Debate replay | **PMs only**, on the stock screen between Key evidence and Your call: read the evidence and the argument, then decide. Collapsed ("Watch"). An **R1 / R2 / R3 stepper** shows one round at a time (O7). Each round has: the round's purpose and the moderator's framing; in **round 1**, the opening statements cut to their first sentence with **Read more**; in **later rounds**, a "positions going in" strip instead of repeating the same openings; and the **replies exactly as logged**, each with a "↩ replying to" chip and a stance chip (Agrees / Partly agrees / Disagrees). The **end-of-round card** shows each agent's vote (Accept / Adjust / Reject), the result ("2 of 4 accepted (3 needed) · no agreement") and **who moved, as logged**, plus any dissent note. If no vote passed, a **moderator card** ends the debate. "Next: round N →" moves through the rounds. Non-debated stocks say there was no debate. Owners don't see the replay. |

---

## 1. Target user

The app has two user types (D14). The user picks one during setup and can switch later. They all look at the same underlying data, but each sees it at a different depth.

| User type | Who they are | What they need on a phone | What can wait |
|---|---|---|---|
| **Portfolio owner** | "These are your stocks and your money." Has money in the 6-stock portfolio, with no finance background. Opens the app once a month when the rebalance lands. | "What's changing, and in plain words, why?" Confidence that the call wasn't arbitrary. | Agent confidence numbers, votes, raw evidence. |
| **Portfolio manager (PM)** | "You manage someone else's money." Oversees the agents and is accountable for the recommendation; tells us when they disagree (D16). Wants to sanity-check the reasoning before trusting it. | Contested and unresolved names first. Each agent's stance and the **evidence behind it**: quant (momentum/returns, volatility, factor exposure, ranks), fundamental (ratios, sector percentile ranks), sentiment (news tone, article count, analyst up/downgrades, headlines), economist (macro regime). Vote tallies. Track record. | Long-form explanations of how debate works. |

## 2. Problem

The project's web UI is a **research cockpit**. It shows the debate floor, BL views and P/Q/Ω matrices, weights against 1/N, the validator, agent inputs and backtests. That suits a laptop and a researcher. On a phone, and for someone who isn't the researcher, it falls short in three ways:

1. **The answer is buried.** Someone who wants to know "what should change in my portfolio this month?" has to read past optimizer output to get to it.
2. **The best explanation is too big.** The debate is the most trustworthy "why" the system has. But one month is 90–250 events across up to 3 rounds and 4 agents, which nobody will read on a 6-inch screen.
3. **There's no feedback loop.** Nothing in the UI tells a non-researcher whether past calls turned out right. Without that, there's no reason to trust this month's call.

## 3. Proposed solution

An Expo (React Native) app that turns each monthly debate into a **short, glanceable recommendation**, with the debate one tap away as the "why", and a history that checks past calls against **real** prices.

**Core flow**

```
Intro (illustration · one line · DEMO PORTFOLIO badge · Let's get started)
   └─► Step 1: your name ─► Step 2: your role (owner / PM)
          └─► This Month ── tap a stock ──► Stock detail
          │      action label per stock          • action + why
          │      [Owner] why + 2–3 plain-English   • [Owner] plain bullets
          │              supporting facts          • "Show the evidence" (owner: a sentence per agent;
          │      [PM] contested first, regime                         PM: every cited number, ✓ = supports)
          │      "How the agents decided" (all)  • [PM] "Your call": agree / disagree ─► feedback form
          │                                       • [PM] debate replay, round by round (D22)
          └─► History
                 list of past months ── tap ──► that month (same screens as above)
                 "were we right?" scorecard from real yfinance prices
          └─► Profile: switch role, [PM] your feedback, about the data, reset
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
- FR-1. On first launch, show the intro screen (D15), then Step 1 (name) and Step 2 (role: Owner / PM, each with its approved description).
- FR-2. Save the profile on the device. Later launches skip the intro and setup.
- FR-3. Profile screen: show name, user type and **portfolio ID** (`MMVUCC-<user_id>`, D11). Allow **switch role** (at the top, takes effect immediately, keeps name and feedback, D20), list a PM's **feedback** (D16), and **reset** (clears the profile and feedback and returns to the intro; a new `user_id` is generated next time).

**This Month (home)**
- FR-4. Show the latest rebalance date. Which month counts as "this month" is **[O3]**.
- FR-5. List all 6 stocks with ticker, company/sector, and action label.
- FR-6. Per user type:
  - *Owner:* a short reason plus 2–3 plain-English supporting facts under each stock (D17).
  - *PM:* sorted so **moderator-decided → debated → agreed**. Each card shows the label, **how much to move** (D20) and a **Review the evidence** button (or the PM's verdict once given). The number of rounds, vote tally and "debate leaned" line are on the stock screen. An **economic regime banner** at the top (rate environment, risk regime, cycle).
  - *Everyone:* a collapsed **"How the agents decided this month"** card (D14): 4 agents → which stocks were contested → debate → labels, using that month's numbers.
  - *PM:* their own verdict on each stock card once given (D16).
- FR-7. Show a clear **demo-data notice**: the run used mock agents and a synthetic market, and this is not investment advice. Exact wording to be agreed.

**Stock detail**
- FR-8. Header: ticker, action label, and the one-line why.
- FR-9. **Debate replay** for debated stocks, grouped by round. Each message shows the agent, their direction, who they're replying to (e.g. "↩ Fundamental"), and their stance (agree / partial / disagree). The end of each round shows the vote result and who changed their mind. If R3 ends without consensus, the replay ends with a **moderator ruling card** giving the committed direction and the moderator's stated reason. The replay format is **[O7]**.
- FR-10. Non-debated stocks: show each agent's Phase-1 view and the note "Agents agreed — no debate needed."
- FR-11. **Evidence** per stock, collapsible (D17). *Owner:* one plain sentence per agent, with that agent's view. *PM:* every number each agent cited, with ✓ on those that support the call (built so far), and later these fuller panels:
  - **Quant:** trailing returns/momentum (3M excess vs benchmark, 12M), volatility, max drawdown, key factor loadings, cross-sectional ranks.
  - **Fundamental:** raw ratios (ROE, EPS growth, P/E, …) and sector percentile ranks.
  - **Sentiment:** article count, average factual and subjective sentiment, analyst upgrades/downgrades, top headlines.
  - **Economist:** macro regime and the sector stance for this stock's sector.
  - Plus each agent's confidence, the validator's hallucination rate (cited numbers traced back to inputs), and the "debate leaned X" line (§3).
- FR-12. *(Was Learner-only explainers, dropped with D14.)* The debate replay (FR-9) may still annotate round purposes, protected dissent and the moderator's mandatory call inline.
- FR-12a. *PM only:* **"Your call"** on each stock (D16): Agree, or Disagree → what you'd do instead + trusted agent + note. Change and Remove are available afterwards.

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
- Intro screen + 2-step setup (name, role) and a local profile with 2 user types (D14, D15)
- This Month: action labels + why (owners in plain English with 2–3 facts, D17), "How the agents decided" for everyone
- Stock detail: debate replay, evidence for both roles (D17), PM "Your call" feedback (D16)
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
- Sending PM feedback anywhere: it stays on the device (D16)
- App Store / Play Store release builds

**Future work:**
- **Event-based rebalancing (D12).** Rebalance when a triggering event happens (e.g. an earnings surprise, a rate decision, a news shock), not only at month-end. The agent that owns that event goes first, and a debate opens only if the others disagree. The app would show a feed of events and the rebalances they caused. This needs the backend to support it first.
- Live price refresh from Yahoo's chart endpoint, with the bundled file as a fallback.
- A real API serving the same `getIndex`/`getMonth` shapes, which also receives PM feedback and feeds it into calibration (so the system learns how much to trust the debate). A push notification when a new rebalance lands. An Owner "approve this rebalance" action.

## 7. Database additions / modifications

The existing project has **no database**: run logs are JSON files. **No existing files or schemas are modified.** This version adds three generated JSON data files and two on-device keys. Field names below are a proposed shape and may change during implementation.

**7.1 `index.json`**: small, loaded at startup (target < 80 KB, D18; measured 70 KB, kept indented for readability). Schema version 3 (it also carries `size_rule`, the sizing rule shown to PMs).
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
             standard: string }, // full, named agents (PM)
      key_facts: [{ agent, name, label, value, display, reads, plain, table_label, value_text }], // 0-3 supporting numbers (D17); none for Hold
      size: { points, text } | null,   // PM position size from the debate's strength (D20); null for Hold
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
  phase1: { [ticker]: { [agent]: { direction, confidence, rationale, cited: [{ name, label, value, display, reads, plain }] } } },
  plain_reasons: { [ticker]: { [agent]: { direction, label, text } } },  // owners' "Show the evidence" (D17)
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
| `profile` | `{ name: string, role: "owner" \| "pm", user_id: string, created_at: ISO string }`. A stored "learner" profile is treated as invalid and goes through setup again (D14). |
| `feedback` | `{ "<as_of>/<ticker>": { as_of, ticker, label_at_time, verdict: "agree" \| "disagree", preferred: direction \| null, trusted_agent: agent \| null, note (≤ 500 chars), updated_at } }` (D16). A disagreement must have `preferred`; invalid entries are dropped on load. Reset clears it. |

The portfolio ID is not stored. It is always computed as `portfolio_initials + "-" + user_id`, so it can never get out of sync.

**7.5 Build rules (approved during implementation, 2026-11-26)**

These are implemented in `scripts/mobile/build_mobile_data.py`:

- **Committed direction** follows `pipeline/phases.py`:
  - no debate → Phase-1 consensus;
  - a debate vote passed → `recommended_direction` of the round whose vote passed;
  - otherwise the moderator (`moderator_final_decision`, else `moderator_skipped`'s kept view).

  This is checked against the pipeline's own `final_view` stock q (34 of 36 stock-months can be compared, and all match).
- **"Debate leaned"** comes from that candidate's `unanchored_calibrated_q`, using the run's own `VIEW_SPREAD_FLOOR`.
- **Why line** is a template built from agent stances plus supporting numbers:
  - Owners get a short, count-based version, followed by **up to 3 supporting facts in plain English** (D17). Owners see plain role names: Price-trend analyst, Company-finances analyst, News analyst, Economist.
  - A number must *support* the label (bullish for Buy more, bearish for Trim) and have a plain-English version. Ambiguous metrics (volatility, factor betas, macro) are never used, and Hold gets no numbers.
  - Facts are picked one per agent on the winning side first, then extras up to 3. Owners see them as plain bullets; PMs see the same facts in the "Most important evidence" box, so the two roles never contradict each other. The PM's sentence no longer repeats a number (D20).
  - Plain sentences come from one template per metric (`PLAIN` in the script). "Similar companies" is used because the example's "sector percentile" ranks compare the 6 portfolio stocks.
  - The Economist's numbers are macro and the same for every stock, so its plain sentence describes its stance on the stock's sector instead.
  - Fundamental values are sector percentile ranks (1.0 = best). For P/E, a higher percentile means cheaper.
- **Truncated text:** debate openings, cut at 300 characters in the logs, are restored from the agent's full Phase-1 rationale when the prefix matches (96/96).
- **Evidence:** each agent's input package for a stock is copied as-is.
- **Outputs** are committed. The script uses only Python's standard library and raises an error on any failed check.

## 8. UI considerations

- **Navigation:** bottom tabs for **This Month** and **History**. Profile sits behind an avatar button in the header. Stock detail pushes onto the stack. **[O5]**
- **Look and feel (D19):**
  - Every color, font and the signature card style live in one file, `mobile/src/theme.ts` (`cardStyle()`, `display()`, `mono()`), so light and dark mode stay consistent.
  - The hard shadow uses React Native's `boxShadow` style (0.76+), which works on iOS, Android and web.
  - Fonts are loaded with `useFonts()` behind the splash screen, falling back to the system font if they fail.
- **Thumb-first:** primary actions and tabs in the bottom half. Rows are at least 44 pt tall.
- **Action labels never rely on color alone:** each label has an icon and text (e.g. ▲ Buy more, ● Hold, ▼ Trim). This matters for color-blind users.
- **Consistent agent identity with the web debate floor:** Quant blue `#3B6FD8`, Fundamental green `#1F8F62`, Sentiment orange `#E07B2C`, Economist purple `#6D4FC9`. The intro illustration reuses the web UI's agent characters as SVG (D15), drawn with `react-native-svg`.
- **Debate on a small screen:** the web uses an office scene with desks. On a phone, a vertical thread reads more naturally, with a "↩ replying to X" chip and a round stepper (R1 / R2 / R3) at the top. **[O7]**
- **Progressive disclosure for the PM:** evidence panels are collapsed by default, so the PM view isn't a wall of numbers.
- **"How the agents decided this month"** and **evidence** are collapsed by default, so they don't get in the way after the first read (D14, D17).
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
11. **User types multiply the UI surface.** This was one reason the Learner was dropped (D14). The two remaining types share the same screens and components, and the role only toggles sections on and off. There are no separate screen trees.
12. **"Buy more / Trim" sounds like advice.** The demo disclaimer must be visible, not buried.
13. **Tooling:** this machine has **Node 25**, which is not an LTS release. Expo targets LTS Node (20/22/24), so we may need to switch versions during setup.
14. **Expo Go limits libraries** to those in the Expo SDK. That's fine for this scope, but anything outside it would need a development build.

15. **Plain-English sentences state "facts" about real companies from simulated data** (D17). For example, "MSFT did 15.9% worse than the stock market", when real MSFT rose over that period. Approved trade-off: the sentences stay clean, and the demo banner on the same screen carries the caveat. If the app ever ran on live data (`--provider live`), this risk would go away.
16. **PM feedback goes nowhere yet** (D16). It's stored only on the device: the pipeline never sees it, reinstalling the app loses it, and Reset clears it. Its value today is showing the flow and what a PM would want to say. Feeding it into calibration is future work (§6).
17. **Owners may read the same sentence twice:** once as a bullet and once in "Show the evidence", because both use each agent's headline number. This was accepted (D17): the bullets are "the strongest numbers", and the evidence is "who said what".
18. **Dropping the Learner** (D14) removes the most explicit teaching of the debate's mechanics: round purposes, guards, protected dissent. "How the agents decided" and the upcoming debate replay carry the essentials.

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
