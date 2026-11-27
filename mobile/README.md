# Agentic Rebalancer: mobile

A phone app for the [agentic portfolio rebalancer](../README.md). Each month, four AI analysts (an Economist, a Quant, a Fundamental analyst and a News analyst) form a view on every stock in a six-stock portfolio and debate the ones they disagree on. The app turns that debate into one clear call per stock (**▲ Buy more**, **● Hold** or **▼ Trim**) and lets you see *why*. A **portfolio owner** gets the why in plain English. A **portfolio manager** gets the evidence and the full debate, and can say whether they agree.

It runs entirely on the phone on the project's own example data, with no backend, models or network needed. The product decisions behind everything below are recorded in [docs/MOBILE_PRD.md](../docs/MOBILE_PRD.md), numbered D1–D22.

> **Demo data.** The agents in these runs reasoned over a **simulated market** using deterministic mock models. The "were we right?" results use **real** prices, so they illustrate the feature rather than measure the agents. Nothing here is investment advice.

---

## Run it

**You need:**
- **Node 24** (the version is pinned in `.nvmrc`);
- **Expo Go** on an iPhone or Android phone, on the same Wi-Fi as your computer.

```bash
cd mobile
nvm use            # switches to Node 24 from .nvmrc
npm install
npx expo start     # scan the QR code with the iPhone Camera (or with Expo Go on Android)
```

Press `w` in the terminal to open the web version instead. That's useful for a quick look, but SF Symbols, native headers and sheets only look right on a phone or simulator.

### On a simulator or emulator

The first time, Expo installs Expo Go on the simulator or emulator for you. On iOS you may need to tap **OK** on an "Open in Expo Go?" prompt.

**iOS Simulator** (macOS only):

1. Install **Xcode** from the Mac App Store.
2. In Xcode → Settings → **Locations**, choose the latest **Command Line Tools**.
3. In Xcode → Settings → **Components**, download an **iOS** simulator runtime. This step is a large download.
4. Then run:

```bash
cd mobile && nvm use
npm run ios        # = npx expo start --ios; or press i in a running `npx expo start`
```

Press `Shift+i` in the Expo terminal to choose a specific simulator. If the CLI seems stuck opening one, boot it yourself, then run `npm run ios` again:

```bash
xcrun simctl list devices available
xcrun simctl boot "iPhone 17"
```

**Android Emulator** (macOS, Windows or Linux):

1. Install **Android Studio** (Standard setup).
2. In Android Studio → Settings → **Android SDK**, install **Android SDK Platform 36**, plus **Build-Tools** and the **Android Emulator** under SDK Tools.
3. Create a virtual device: **More Actions → Virtual Device Manager → +**.
4. Add the SDK to your shell. On macOS with zsh, add these lines to `~/.zshrc`, then `source ~/.zshrc` and check that `adb` runs:

```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
```

5. Start the virtual device (the ▶ button in Device Manager), then run:

```bash
cd mobile && nvm use
npm run android    # = npx expo start --android
```

Expo's full guides: [iOS Simulator](https://docs.expo.dev/workflow/ios-simulator/) · [Android Emulator](https://docs.expo.dev/workflow/android-studio-emulator/).

**If something looks stale or won't load:**
- `npx expo start --clear` restarts with a clean cache.
- `npx expo start --tunnel` works on Wi-Fi networks that block phone-to-computer connections.

### Checks

```bash
npm test           # 50 Jest tests: data integrity, labels, sizes, scoring, profile, feedback, replay
npm run typecheck  # TypeScript, including typed routes
npm run lint       # ESLint (eslint-config-expo)
```

### Rebuilding the data (optional)

The app's data is generated from the project's 6-month backtest example and is already committed. Rebuild it only if the source data or the rules change:

```bash
# from the repo root; standard-library Python only
python3 scripts/mobile/build_mobile_data.py
```

The build script runs its own checks and stops with an error if any fails:
- every label matches the pipeline's own recorded final views;
- every cited number has a readable name;
- the generated month table matches the data.

The real prices for "were we right?" were fetched once with yfinance and committed (`assets/data/prices.json`). To refetch them:

```bash
make install                              # the project's Python 3.12 venv
.venv/bin/pip install "yfinance==1.4.1"   # pinned in requirements.txt
.venv/bin/python scripts/mobile/fetch_prices.py
python3 scripts/mobile/build_mobile_data.py
```

---

## Main features and design, and why

### The look: bold but professional

- **Warm and outlined.** A cream page (`#FBF6EC`) with white cards. Every card has a thin **ink outline** and a small **hard shadow** with no blur, so each card reads as a solid object you can tap. Quieter things (inputs, unselected options) get a faint hairline instead.
- **Labels never rely on color alone.** Every call pairs an icon with a word (▲ Buy more, ● Hold, ▼ Trim), so it still reads for color-blind users and in grayscale.
- **It feels physical.** Cards and the main button sink into their shadow when pressed.
- **Dark mode matches.** A deep navy page with cream outlines and darker tints, following the phone's setting (D19).

*Why?* The web UI is a research cockpit. On a phone, the app needed to feel friendly and confident without looking like a toy, and calls had to be readable at a glance.

### Two kinds of user, chosen at setup

An intro screen leads to a two-step setup: **your name**, then **your role**. Switch role any time from Profile; your name and feedback are kept.

- **Portfolio owner:** *"These are your stocks and your money."* Owners want to know what to do and whether to trust it, not the mechanics.
- **Portfolio manager:** *"You manage someone else's money."* PMs are accountable for the call, so they get the evidence and a way to push back.

**Design:**
- **The intro** reuses the web UI's four agent characters, seated around a table with the portfolio on it. Two of them have ▲ / ▼ speech bubbles, so the app's idea (they debate) shows before you read a word.
- **A "DEMO PORTFOLIO" badge** sits above it.
- **Setup is one question per screen**, with a progress bar ("STEP 1 OF 2"). The selected role card gets the full outline and shadow, while the other stays quiet.
- **Profile opens as a sheet** with **Switch role** at the top, a clear **✕** to close, and **Reset** at the bottom behind a warning.

### One clear call per stock, straight from the debate

Each stock gets **▲ Buy more**, **● Hold** or **▼ Trim**. The label is the view the pipeline actually committed to:
- the Phase-1 consensus if the agents agreed;
- the round whose vote passed if they debated;
- the moderator's ruling if no vote passed after 3 rounds.

The app copies that direction and **never recomputes it**, so every screen agrees (D9, D10).

**Design:**
- **This Month opens with a big month** ("Jun 2024") and **three count tiles** in the label tints (1 Buy more · 1 Hold · 4 Trim): the month at a glance before any detail.
- **Each stock is one card** with a large ticker and the call as a tinted chip.

*Why labels, not portfolio weights?* The app deliberately leaves the Black-Litterman optimizer out (D1) and focuses on the debate.

### Owners: the why in plain English, with proof

Under each label, owners see a short reason ("3 of 4 analysts say Trim. No debate needed.") and **2–3 supporting facts in plain words**, for example *"Over the last 3 months, MSFT did 15.9% worse than the stock market as a whole."* **"Show the evidence"** gives one plain sentence per agent, saying what each said and why (D17).

**Design:**
- **Each fact sits in its own soft inset box**, with a bullet in the call's color, so a card reads as a claim plus its proof.
- **Agents appear under plain role names** ("Price-trend analyst", "News analyst").

*Why?* An owner with no finance background can't act on "3-month return vs benchmark −15.9%". They can act on what it means.

### PMs: the call, the size, then the evidence

A PM's card shows only the call and **how much to move**, for example *"Trim by about 2% of the portfolio"*, plus a **Review the evidence · do you agree?** button. That button opens the stock with:

1. **The reasoning:** who said what, how it was settled, and where the debate leaned.
2. **Key evidence:** a highlighted **"Most important evidence for ▼ Trim"** box, then every number each agent cited as an aligned table, with ✓ on the ones that support the call.
3. **The debate:** a round-by-round replay (R1 / R2 / R3). It shows the moderator's framing, the opening statements, the replies (with who each one answers and whether it agrees), each round's vote and who moved, and the moderator's ruling when there was one (D22).
4. **Your call:** **Agree**, or **Disagree** with what you'd do instead, which agent you trust most, and a note. Your verdict then shows on the stock's card and in Profile (D16).

**Design:**
- **One number per card.** The size is the largest text on a PM's card, in the call's color. Everything else is one tap deeper.
- **Nothing is forced open at once.**
  - Key evidence (**SHOW / HIDE**) and the debate (**WATCH / HIDE**) collapse independently.
  - Long opening statements show one sentence with **READ MORE**.
  - Arriving through "Review the evidence" opens Key evidence for you; the debate stays closed until you ask for it. The screen never looks crammed.
- **The evidence is a real table:**
  - metric names on the left (they wrap if long), values right-aligned in mono;
  - one inset panel per agent;
  - the "most important" box in the call's tint, so it's the first thing the eye lands on.
- **The debate reads like a chat:**
  - each message has the agent's color dot, a "↩ replying to" chip, and a colored stance chip (Agrees / Partly agrees / Disagrees);
  - each round ends with vote chips and a passed / no-agreement line.
- **Your verdict** replaces the Review button on the card, so you can see at a glance which stocks you've already reviewed.

### History: were we right? (honestly)

- **The headline:** **"18 of 31 calls right"** against real yfinance prices. A Buy more is right if the stock beat the average of the 6 stocks over the month it was held; a Trim is right if it lagged.
- **The context, right next to the number:** the agents saw a simulated market, and with 31 calls, **a coin flip gets 18 or more about 1 time in 4**. That chance is calculated, not typed in.
- **Every month:** six ticker chips marked ✓, ✗ or – (Hold isn't scored). Opening a month shows each card's result: owners get it in words, PMs in numbers (D21).

**Design:**
- **The caveats sit in a soft yellow panel directly under the score**, not in a footnote.
- **Each month is a card** with a "4 / 5 RIGHT" badge and the six chips.
- **Each card's result is a colored strip**: green when right, blush when wrong, lavender for Hold.

*Why the caveats?* The agents never saw real prices (synthetic and real monthly returns agree in direction only 17 of 36 times). A score without that context would claim a skill nobody demonstrated.

### Built for a phone

- **Offline and fast.** A build step turns the 1.1 MB backtest into a small `index.json`, loaded at startup, and one file per month, loaded only when you open that month. Screens show straight away; only the evidence and the debate wait for their month's file (D6).
- **Fails loudly.** The data carries a schema version, and the app refuses data built by a different version of the script.

---

## How the code is organised

| Path | What's there |
|---|---|
| `src/app/` | Screens, one file per route (Expo Router): `welcome/` (setup), `(tabs)/` (This Month, History), `month/[asOf]/` (a month, a stock), `profile.tsx`, `feedback/` |
| `src/components/` | Building blocks: stock card, evidence, debate replay, Your call, theme UI pieces |
| `src/data/` | Types for the JSON, the lazy-loading repository, `use()` + Suspense hooks, the generated month table |
| `src/month/`, `src/history/`, `src/debate/`, `src/feedback/`, `src/profile/` | Pure logic (no React), each covered by tests in `__tests__/` |
| `src/theme.ts` | Every color, font and the card style, for light and dark |
| `assets/data/` | Generated data: `index.json`, `months/*.json`, `prices.json` |
| `../scripts/mobile/` | The Python build scripts that produce `assets/data/` |

---

## Future work

- **Event-based rebalancing.** Rebalance when something happens (an earnings surprise, a rate decision, a news shock), not only at month-end. The agent that owns that kind of event speaks first, and a debate opens only if the others disagree. The app would show a feed of events and the rebalances they triggered. This needs backend support first (D12).
- **Changing the data frequency.** Today everything is monthly. The next step is weekly or daily views, a configurable rebalance cadence, and a holding period that matches it, so "were we right?" is scored over the same window the call was made for.
- **A live backend.** Serve `getIndex()` / `getMonth()` from an API with the same shapes. New rebalances would arrive without an app update, with a push notification when one lands.
- **Live data and real models.** Run the pipeline with `--provider live` and real Gemma/Gemini agents. Inputs and outcomes would then come from the same world, and the scorecard would become a genuine (if small-sample) evaluation rather than an illustration.
- **Live prices.** Refresh real prices from Yahoo's chart endpoint, with the bundled file as a fallback.
- **PM feedback that matters.** Send Agree / Disagree verdicts to the backend and feed them into the calibration that decides how much to trust the debate. Today feedback stays on the device.
- **Real accounts and multiple portfolios.** Sign-in, more than the one demo portfolio, and roles enforced as permissions rather than views.
- **Owner actions.** An "approve this rebalance" step, and plain-English alerts when a call changes.
