"""Build the mobile app's data files from the 6-month backtest example.

Reads   examples/backtest_example_2024-01-31_2024-06-30.json   (1.1 MB, 6 full debates)
Writes  mobile/assets/data/index.json                    small; loaded at app start
        mobile/assets/data/months/<as_of>.json           one per month; loaded on demand
        mobile/src/data/month-loaders.generated.ts       the app's table of month files

Every derivation happens here, so the phone only renders. The rules were
approved in docs/MOBILE_PRD.md (D9, D10, plus the build rules approved during
implementation):

* Committed direction per stock (mirrors pipeline/phases.py):
    - no debate                -> Phase-1 consensus (agent_consensus_baseline)
    - a debate vote passed     -> recommended_direction of the round whose vote passed
    - no vote passed by R3     -> moderator: moderator_final_decision if it ruled,
                                  else moderator_skipped's retained (last committed) view
* "Debate leaned X": direction of that same candidate's unanchored_calibrated_q,
  using the run's own neutral threshold (VIEW_SPREAD_FLOOR); stored only when it
  differs from the committed direction.
* Debate opening messages are truncated at 300 chars in the logs; each is the start
  of the agent's full Phase-1 rationale, so the full text is restored when it matches.
* One-line "why": template from agent stances + one key number from the winning side.

Standard library only. Any failed consistency check raises, so bad data never
reaches the app silently.

Usage:
    python scripts/mobile/build_mobile_data.py
    python scripts/mobile/build_mobile_data.py --input <backtest.json> --out <dir>
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DEFAULT_INPUT = REPO / "examples" / "backtest_example_2024-01-31_2024-06-30.json"
DEFAULT_OUT = REPO / "mobile" / "assets" / "data"
DEFAULT_LOADERS = REPO / "mobile" / "src" / "data" / "month-loaders.generated.ts"
SCHEMA_VERSION = 3  # 2: key_facts + plain_reasons; 3: PM position size

AGENTS = ["economist", "quant", "fundamental", "sentiment"]  # Economist runs first
LABELS = {"long": "Buy more", "neutral": "Hold", "short": "Trim"}

AGENT_NAMES = {
    # PM and Learner
    "standard": {"economist": "Economist", "quant": "Quant",
                 "fundamental": "Fundamental", "sentiment": "Sentiment"},
    # Portfolio owner: plain role names (approved)
    "owner": {"economist": "Economist", "quant": "Price-trend analyst",
              "fundamental": "Company-finances analyst", "sentiment": "News analyst"},
}

# Titles from ROUND_JOBS in src/agentic_bl/pipeline/phases.py
ROUND_TITLES = {1: "Sharing what each only knows",
                2: "What happens next month?",
                3: "Settling the disagreement"}


# --------------------------------------------------------------------------- #
# Readable names for the numbers agents cite.
# Fundamental's roe / eps_growth_ttm / pe_ratio are SECTOR PERCENTILE RANKS
# (0..1), not the raw ratios, so they are labelled that way.
# --------------------------------------------------------------------------- #
def _minus(s: str) -> str:
    return s.replace("-", "−")  # typographic minus sign


def pct_signed(v: float) -> str:
    if round(v * 100, 1) == 0:
        return "0.0%"  # avoid "+0.0%" / "-0.0%"
    return _minus(f"{v * 100:+.1f}%")


def pct(v: float) -> str:
    return f"{v * 100:.1f}%"


def ordinal_pctile(v: float) -> str:
    n = round(v * 100)
    suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix} percentile in sector"


def num2(v: float) -> str:
    if round(v, 2) == 0:
        return "0.00"  # avoid "-0.00"
    return _minus(f"{v:+.2f}")


INT = lambda v: f"{int(v)}"  # noqa: E731

# name: (readable label, formatter, polarity, centre)
#   polarity +1 = higher is bullish, -1 = higher is bearish, 0 = ambiguous
#   (ambiguous numbers are never used as the "key number", approved rule).
#   centre = the neutral value (0 for returns/sentiment, 0.5 for percentile ranks).
# All fundamental percentile ranks are "1.0 = best in sector"; for P/E the
# fixture ranks with higher_is_better=False, so a HIGH percentile = CHEAPER.
METRICS = {
    # quant
    "excess_ret_3m_vs_benchmark": ("3-month return vs benchmark", pct_signed, +1, 0.0),
    "ret_12m": ("12-month return", pct_signed, +1, 0.0),
    "alpha_annualized": ("annual alpha (factor model)", pct_signed, +1, 0.0),
    "net_style_factor_support": ("net style-factor support", pct_signed, +1, 0.0),
    "vol_252d": ("1-year volatility", pct, 0, 0.0),
    "hml_beta": ("value-factor exposure", num2, 0, 0.0),
    "smb_beta": ("size-factor exposure", num2, 0, 0.0),
    "cma_beta": ("investment-factor exposure", num2, 0, 0.0),
    "rmw_beta": ("profitability-factor exposure", num2, 0, 0.0),
    # fundamental (sector percentile ranks + analyst upside)
    "roe": ("ROE", ordinal_pctile, +1, 0.5),
    "eps_growth_ttm": ("EPS growth", ordinal_pctile, +1, 0.5),
    "pe_ratio": ("valuation (P/E, higher = cheaper)", ordinal_pctile, +1, 0.5),
    "implied_upside": ("upside to analyst target", pct_signed, +1, 0.0),
    # sentiment
    "relevance_weighted_sentiment": ("news sentiment (−1 to +1)", num2, +1, 0.0),
    "surviving_article_count": ("articles this month", INT, 0, 0.0),
    "analyst_upgrades": ("analyst upgrades", INT, +1, 0.0),
    "analyst_downgrades": ("analyst downgrades", INT, -1, 0.0),
    # economist (macro, identical for every stock -> ambiguous for a single stock)
    "vix": ("VIX (market fear gauge)", lambda v: f"{v:.1f}", 0, 0.0),
    "fed_funds_rate": ("Fed funds rate", lambda v: f"{v:.2f}%", 0, 0.0),
    "yield_curve_10y2y": ("10y–2y yield curve", lambda v: _minus(f"{v:+.2f} pts"), 0, 0.0),
    "yield_10y": ("10-year Treasury yield", lambda v: f"{v:.2f}%", 0, 0.0),
    "manufacturing_production_yoy": ("manufacturing output, YoY", lambda v: _minus(f"{v:+.1f}%"), 0, 0.0),
    "oil_wti_yoy": ("oil price, YoY", lambda v: _minus(f"{v:+.1f}%"), 0, 0.0),
}


# --------------------------------------------------------------------------- #
# Plain English for portfolio owners (approved): one sentence per metric.
# The simulated-market caveat is carried by the app's demo banner (approved).
#
# The "sector percentile" ranks in the example data are computed across the
# portfolio's own stocks, so sentences say "similar companies", not "its industry".
# --------------------------------------------------------------------------- #
def _abs_pct(v: float) -> str:
    return f"{abs(v) * 100:.1f}%"


def _rank(p: float, what: str) -> str:
    """Percentile rank (1.0 = best) as words plus a number."""
    if p >= 0.999:
        return f"is the best of the similar companies we compared it with for {what}"
    if abs(p - 0.5) < 1e-9:
        return f"is in the middle of similar companies for {what}"
    if p > 0.5:
        return f"ranks in the top {round((1 - p) * 100)}% of similar companies for {what}"
    return f"ranks in the bottom {round(p * 100)}% of similar companies for {what}"


def _news_tone(v: float) -> str:
    if v >= 0.15:
        return "mostly positive"
    if v >= 0.05:
        return "slightly positive"
    if v > -0.05:
        return "mixed"
    if v > -0.15:
        return "slightly negative"
    return "mostly negative"


def _analysts(n: float, t: str, verb: str) -> str:
    n = int(n)
    if n == 0:
        return f"No professional analysts {verb} their rating on {t} this month."
    return f"{n} professional analyst{'s' if n != 1 else ''} {verb} their rating on {t} this month."


def _excess_3m(v: float, t: str) -> str:
    if round(abs(v) * 100, 1) == 0:
        return f"Over the last 3 months, {t} moved in line with the stock market as a whole."
    return (f"Over the last 3 months, {t} did {_abs_pct(v)} {'better' if v > 0 else 'worse'} "
            "than the stock market as a whole.")


def _ret_12m(v: float, t: str) -> str:
    if round(abs(v) * 100, 1) == 0:
        return f"Over the past year, {t}'s share price barely moved."
    return f"Over the past year, {t}'s share price {'rose' if v > 0 else 'fell'} {_abs_pct(v)}."


def _upside(v: float, t: str) -> str:
    if round(abs(v) * 100, 1) == 0:
        return f"Professional analysts expect {t}'s share price to stay about where it is."
    return (f"Professional analysts expect {t}'s share price to {'rise' if v > 0 else 'fall'} "
            f"about {_abs_pct(v)} from here.")


def _style_trends(v: float, t: str) -> str:
    effect = f"working in {t}'s favour" if v > 0 else f"working against {t}"
    return ("Current market trends (such as whether investors prefer cheaper or faster-growing "
            f"companies) are {effect}.")


# name -> function(value, ticker) -> sentence (None = no plain version; not shown to owners)
PLAIN = {
    "excess_ret_3m_vs_benchmark": _excess_3m,
    "ret_12m": _ret_12m,
    "alpha_annualized": lambda v, t: (
        f"Even after allowing for how the whole market moved, {t} has done about {_abs_pct(v)} "
        f"a year {'better' if v > 0 else 'worse'} than expected."),
    "net_style_factor_support": lambda v, t: _style_trends(v, t),
    "vol_252d": lambda v, t: f"{t}'s share price typically swings by about {_abs_pct(v)} over a year.",
    "roe": lambda v, t: f"{t} {_rank(v, 'turning its money into profit')}.",
    "eps_growth_ttm": lambda v, t: f"{t} {_rank(v, 'how fast its profits are growing')}.",
    "pe_ratio": lambda v, t: f"{t} {_rank(v, 'how cheap its shares are compared with its profits')}.",
    "implied_upside": _upside,
    "relevance_weighted_sentiment": lambda v, t: (
        f"Recent news about {t} has been {_news_tone(v)} "
        f"(a score of {num2(v)} on a scale from −1 to +1)."),
    "surviving_article_count": lambda v, t: f"We read {int(v)} news articles about {t} this month.",
    "analyst_upgrades": lambda v, t: _analysts(v, t, "raised"),
    "analyst_downgrades": lambda v, t: _analysts(v, t, "lowered"),
}


def describe_metric(name: str, value: float, ticker: str) -> dict:
    if name not in METRICS:
        raise KeyError(f"No readable name for cited metric '{name}'. Add it to METRICS.")
    label, fmt, polarity, centre = METRICS[name]
    signal = (value - centre) * polarity  # >0 bullish, <0 bearish, 0 = no signal
    reads = "bullish" if signal > 0 else "bearish" if signal < 0 else "neutral"
    plain = PLAIN[name](value, ticker) if name in PLAIN else None
    # Compact pieces for the PM's evidence table: label on the left, value on the right.
    if fmt is ordinal_pctile:
        n = round(value * 100)
        suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
        short_label, value_text = f"{label}, sector rank", f"{n}{suffix} pctl"
    else:
        short_label, value_text = label, fmt(value)
    return {"name": name, "label": label, "value": value,
            "display": f"{label} {fmt(value)}", "reads": reads, "plain": plain,
            "table_label": short_label, "value_text": value_text}


CYCLE_WORDS = {"expansion": "a growing economy", "mid_cycle": "an economy in mid-cycle",
               "contraction": "a shrinking economy"}
STANCE_WORDS = {"overweight": "favour", "neutral": "neither help nor hurt",
                "underweight": "work against"}


def plain_reasons(p1: dict, ticker: str, sector: str, stance: str | None, regime: dict) -> dict:
    """One plain sentence per agent, for owners' "Show the evidence" (approved).

    Each agent's sentence uses its first cited number that points the same way as
    its own view (for a neutral agent, its first number with a plain version).
    The Economist's numbers are macro and identical for every stock, so its
    sentence describes its stance on the stock's sector instead.
    """
    out = {}
    for agent in AGENTS:
        view = p1[agent]
        if agent == "economist":
            cycle = CYCLE_WORDS.get(regime["cycle"], regime["cycle"].replace("_", " "))
            text = (f"With interest rates {regime['rate_environment']}, markets {regime['risk_regime']} "
                    f"and {cycle}, conditions {STANCE_WORDS.get(stance or 'neutral', 'neither help nor hurt')} "
                    f"{sector} companies like {ticker}.")
        else:
            wanted = {"long": "bullish", "short": "bearish"}.get(view["direction"])
            candidates = [c for c in view["cited"] if c["plain"]]
            match = [c for c in candidates if wanted is None or c["reads"] == wanted]
            pick = (match or candidates or [None])[0]
            text = pick["plain"] if pick else None
        out[agent] = {"direction": view["direction"], "label": LABELS[view["direction"]], "text": text}
    return out


# --------------------------------------------------------------------------- #
# Small helpers
# --------------------------------------------------------------------------- #
def direction_from_q(q: float, floor: float) -> str:
    """Same rule as pipeline/phases.py::direction_from_q."""
    if abs(q) < floor:
        return "neutral"
    return "short" if q < 0 else "long"


def join_names(names: list[str]) -> str:
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + " and " + names[-1]


def cap(s: str) -> str:
    return s[:1].upper() + s[1:]


class Events:
    """Index a run's event list once, so lookups are cheap and readable."""

    def __init__(self, events: list[dict]):
        self.all = events

    def of(self, type_: str, ticker: str | None = None, rnd: int | None = None) -> list[dict]:
        return [e for e in self.all
                if e["type"] == type_
                and (ticker is None or e["ticker"] == ticker)
                and (rnd is None or e["round"] == rnd)]

    def one(self, type_: str, ticker: str | None = None, rnd: int | None = None) -> dict:
        found = self.of(type_, ticker, rnd)
        if len(found) != 1:
            raise ValueError(f"Expected exactly one {type_} for {ticker} R{rnd}, got {len(found)}")
        return found[0]


# --------------------------------------------------------------------------- #
# Core derivation: committed direction + where it came from
# --------------------------------------------------------------------------- #
def committed_view(ev: Events, ticker: str, floor: float) -> dict:
    base = ev.one("agent_consensus_baseline", ticker)["payload"]
    results = ev.of("consensus_result", ticker)

    if not results:  # never contested -> Phase-1 consensus
        return {"direction": base["direction"], "q": base["q"], "confidence": base["confidence"],
                "source": "phase1_consensus", "debated": False, "rounds": 0,
                "decided_by_moderator": False, "debate_leaned": None, "final_votes": None}

    rounds = max(e["round"] for e in results)
    passed = [e for e in results if e["payload"]["resolved"]]
    if len(passed) > 1:
        raise ValueError(f"{ticker}: more than one passing vote; debate should stop at the first")

    if passed:
        rnd = passed[0]["round"]
        cand = ev.one("agent_consensus_candidate", ticker, rnd)["payload"]
        res = passed[0]["payload"]
        view = {"direction": cand["recommended_direction"], "q": cand["recommended_q"],
                "confidence": cand["recommended_confidence"], "source": "debate_consensus",
                "decided_by_moderator": False,
                "final_votes": {"accepts": res["accepts"], "eligible": res["eligible_voters"],
                                "threshold": res["threshold"]}}
        leaned_q = cand["unanchored_calibrated_q"]
    else:
        ruled = ev.of("moderator_final_decision", ticker)
        skipped = ev.of("moderator_skipped", ticker)
        if ruled:
            p = ruled[0]["payload"]
            view = {"direction": p["direction"], "q": p["q"], "confidence": p["confidence"],
                    "moderator_kind": "ruled"}
            leaned_q = p["unanchored_calibrated_q"]
        elif skipped:
            p = skipped[0]["payload"]
            view = {"direction": p["retained_direction"], "q": p["retained_q"],
                    "confidence": p["retained_confidence"], "moderator_kind": "kept"}
            leaned_q = None  # moderator kept the committed view; no new proposal
        else:
            raise ValueError(f"{ticker}: unresolved debate with no moderator event (D10 requires one)")
        view.update({"source": "moderator", "decided_by_moderator": True, "final_votes": None})

    leaned = None if leaned_q is None else direction_from_q(leaned_q, floor)
    view.update({"debated": True, "rounds": rounds,
                 "debate_leaned": leaned if leaned != view["direction"] else None})
    return view


def phase1_views(ev: Events, ticker: str) -> dict:
    out = {}
    for e in ev.of("signal_emitted", ticker):
        p = e["payload"]
        out[e["agent"]] = {
            "direction": p["direction"],
            "confidence": p["confidence"],
            "rationale": p["rationale"],
            "cited": [describe_metric(c["name"], c["value"], ticker) for c in p["cited_values"]],
        }
    missing = set(AGENTS) - set(out)
    if missing:
        raise ValueError(f"{ticker}: missing Phase-1 view from {sorted(missing)}")
    return out


# --------------------------------------------------------------------------- #
# One-line "why": template from agent stances + one key number (approved)
# --------------------------------------------------------------------------- #
def key_facts(view: dict, p1: dict, limit: int = 3) -> list[dict]:
    """Up to `limit` cited numbers that support the call (approved rules).

    * Hold gets no numbers.
    * Winning side = agents whose Phase-1 direction equals the committed direction,
      stock-specific agents before the Economist, then most confident first.
    * A number qualifies if it reads the same way as the label (bullish for
      Buy more, bearish for Trim) and has a plain-English version for owners.
    * First pass: one number from each winning agent (variety builds trust);
      second pass: fill up to `limit` with their other qualifying numbers.
    """
    wanted = {"long": "bullish", "short": "bearish"}.get(view["direction"])
    if wanted is None:
        return []
    side = [a for a in AGENTS if p1[a]["direction"] == view["direction"]]
    side.sort(key=lambda a: (a == "economist", -p1[a]["confidence"]))
    qualifying = {a: [c for c in p1[a]["cited"] if c["reads"] == wanted and c["plain"]] for a in side}

    picked: list[dict] = []
    for agent in side:  # pass 1: one per agent
        if qualifying[agent] and len(picked) < limit:
            picked.append({"agent": agent, **qualifying[agent][0]})
    for agent in side:  # pass 2: fill
        for cited in qualifying[agent][1:]:
            if len(picked) < limit:
                picked.append({"agent": agent, **cited})
    return picked


def why_line_owner(view: dict, p1: dict) -> str:
    """Short, count-based version for portfolio owners (approved).

    Agent names are left out here; the debate screen shows who said what.
    The supporting numbers are shown separately, as plain-English bullets.
    """
    label = LABELS[view["direction"]]
    n = view["rounds"]
    rounds_txt = f"{n} round{'s' if n != 1 else ''}"
    if not view["debated"]:
        k = sum(1 for a in AGENTS if p1[a]["direction"] == view["direction"])
        if k == len(AGENTS):
            text = f"All {k} analysts say {label}. No debate needed."
        else:
            text = f"{k} of {len(AGENTS)} analysts {'says' if k == 1 else 'say'} {label}. No debate needed."
    elif view["source"] == "debate_consensus":
        v = view["final_votes"]
        text = (f"Analysts disagreed; after {rounds_txt} of debate, "
                f"{v['accepts']} of {v['eligible']} agreed on {label}.")
    elif view.get("moderator_kind") == "kept":
        text = f"Analysts disagreed for {rounds_txt}; the moderator kept {label}."
    else:
        text = f"Analysts were still split after {rounds_txt}; the moderator ruled {label}."
    return text


def why_line(view: dict, p1: dict, names: dict) -> str:
    """Full, named version for PMs: who said what and how it was settled.

    No number is appended: the PM's stock screen shows the supporting numbers in
    its "Most important evidence" box, so repeating one here was redundant (D20).
    """
    def group(direction: str) -> list[str]:
        return [names[a] for a in AGENTS if p1[a]["direction"] == direction]

    label = LABELS[view["direction"]]

    if not view["debated"]:
        parts = []
        # committed side first, then the rest
        order = [view["direction"]] + [d for d in ("long", "neutral", "short") if d != view["direction"]]
        for d in order:
            g = group(d)
            if g:
                parts.append(f"{join_names(g)} {'says' if len(g) == 1 else 'say'} {LABELS[d]}")
        text = cap("; ".join(parts)) + ". No one argued the other way, so there was no debate."
    else:
        # A debate only opens when Phase-1 views straddle long and short,
        # so both groups are normally non-empty; fall back gracefully if not.
        sides = [f"{join_names(g)} said {LABELS[d]}" for d, g in
                 (("long", group("long")), ("short", group("short"))) if g]
        split = cap("; ".join(sides)) + "." if sides else "The agents disagreed."
        n = view["rounds"]
        rounds_txt = f"{n} round{'s' if n != 1 else ''}"
        if view["source"] == "debate_consensus":
            v = view["final_votes"]
            text = f"{split} After {rounds_txt} of debate, {v['accepts']} of {v['eligible']} agents agreed on {label}."
        elif view.get("moderator_kind") == "kept":
            text = (f"{split} No vote passed in {rounds_txt}, but by the end the agents no longer "
                    f"split between Buy more and Trim, so the moderator kept {label}.")
        else:
            text = f"{split} Still split after {rounds_txt}, so the moderator ruled {label}."
    return text


# --------------------------------------------------------------------------- #
# Debate thread for the replay screen
# --------------------------------------------------------------------------- #
def debate_thread(ev: Events, ticker: str, p1: dict, stats: dict) -> dict | None:
    rounds_present = sorted({e["round"] for e in ev.of("consensus_result", ticker)})
    if not rounds_present:
        return None

    rounds = []
    for r in rounds_present:
        framing = ev.of("moderator_framing", ticker, r)
        messages = []
        for e in ev.of("agent_message", ticker, r):
            p = e["payload"]
            if e["agent"] not in AGENTS or p["kind"] not in ("opening", "reply"):
                continue  # consensus/dissent lines are shown as structured cards instead
            text, restored = p["message"], False
            if p["kind"] == "opening":
                full = p1[e["agent"]]["rationale"]
                stats["openings"] += 1
                if full.startswith(text) and len(full) > len(text):
                    text, restored = full, True
                    stats["restored"] += 1
                elif len(text) >= 300 and not full.startswith(text):
                    text += "…"
            messages.append({"agent": e["agent"], "kind": p["kind"], "direction": p.get("direction"),
                             "responding_to": p.get("responding_to"), "stance": p.get("stance"),
                             "text": text, "text_restored": restored})

        cand = ev.one("agent_consensus_candidate", ticker, r)["payload"]
        res = ev.one("consensus_result", ticker, r)["payload"]
        summary = ev.one("round_summary", ticker, r)["payload"]
        tiebreak = ev.of("agent_resolution_candidate", ticker, r)
        dissent = [e["payload"]["message"] for e in ev.of("agent_message", ticker, r)
                   if e["payload"]["kind"] == "dissent_explanation"]
        rounds.append({
            "round": r,
            "title": ROUND_TITLES.get(r, f"Round {r}"),
            "framing": None if not framing else {
                "conflict_type": framing[0]["payload"].get("conflict_type"),
                "what_will_resolve_this": framing[0]["payload"].get("what_will_resolve_this"),
                "sides": framing[0]["payload"].get("agents_on_each_side"),
            },
            "messages": messages,
            "positions_after": summary["positions_after_round"],
            "changed_minds": summary["facts_conceded"],
            "candidate": {"direction": cand["recommended_direction"], "q": cand["recommended_q"]},
            "votes": {e["agent"]: {"vote": e["payload"]["vote"],
                                   "preferred_direction": e["payload"]["preferred_direction"]}
                      for e in ev.of("vote_cast", ticker, r)},
            "result": {"accepts": res["accepts"], "threshold": res["threshold"],
                       "eligible": res["eligible_voters"], "resolved": res["resolved"]},
            "protected_dissent": tiebreak[0]["payload"].get("dissent_protected") if tiebreak else None,
            "dissent_note": dissent[0] if dissent else None,
        })

    moderator = None
    ruled, skipped = ev.of("moderator_final_decision", ticker), ev.of("moderator_skipped", ticker)
    if ruled:
        p = ruled[0]["payload"]
        moderator = {"kind": "ruled", "direction": p["direction"], "q": p["q"],
                     "reason": p.get("moderator_reasoning_summary") or p.get("message")}
    elif skipped:
        p = skipped[0]["payload"]
        moderator = {"kind": "kept", "direction": p["retained_direction"], "q": p["retained_q"],
                     "reason": p["message"], "final_directions": p.get("eligible_directions")}
    return {"rounds": rounds, "moderator": moderator}


def evidence(meta: dict, ticker: str) -> dict:
    """Each agent's input package for this stock, copied as-is (approved)."""
    ai = meta["agent_inputs"]
    econ = ai["economist"]
    sector = econ["universe_sector_mapping"][ticker]
    return {
        "quant": ai["quant"]["stock_features"][ticker],
        "fundamental": ai["fundamental"]["stocks"][ticker],
        "sentiment": ai["sentiment"]["stocks"][ticker],
        "economist": {"sector": sector, "sector_stance": econ["sector_stances"].get(sector),
                      "regime": econ["derived_regime"]},
    }


# --------------------------------------------------------------------------- #
# "Were we right?" against REAL prices (PRD D3/D4, O2)
# --------------------------------------------------------------------------- #
# --------------------------------------------------------------------------- #
# PM position size (approved, D20): an illustrative rule from the debate's
# strength, NOT the optimizer (D1). The optimizer's recorded weights move in the
# label's direction in only 15 of 31 calls, so they would contradict the labels.
# --------------------------------------------------------------------------- #
SIZE_MAX_POINTS = 3.0  # the strongest call in the data maps to 3 points of the portfolio
SIZE_RULE = ("Illustrative sizing from the strength of the agents' committed view (q): "
             "the strongest call in this data = 3 points of the portfolio, others scaled "
             "linearly and rounded to the nearest 0.5. Not the optimizer's weights.")


def position_size(direction: str, q: float, q_max: float) -> dict | None:
    """'Trim by about 2% of the portfolio' / 'Buy about 2.5% more'. None for Hold."""
    if direction == "neutral" or q_max <= 0:
        return None
    points = max(0.5, round(abs(q) / q_max * SIZE_MAX_POINTS * 2) / 2)  # nearest 0.5, at least 0.5
    amount = f"{points:g}%"
    text = (f"Buy about {amount} more of the portfolio" if direction == "long"
            else f"Trim by about {amount} of the portfolio")
    return {"points": points, "text": text}


def score_month(stocks: dict, prices: dict, as_of: str, hold_end: str) -> dict:
    """Add each stock's real holding-month return and right/wrong; return the scorecard.

    O2 (approved): relative to the equal-weight average of the 6 stocks.
    Buy more is right if the stock beat the average, Trim if it lagged it.
    Hold is not scored.
    """
    start, end = prices["month_end"][as_of], prices["month_end"][hold_end]
    returns = {t: end["close"][t] / start["close"][t] - 1 for t in stocks}
    average = sum(returns.values()) / len(returns)

    tol = 1e-9  # an exact tie with the average neither "beat" nor "lagged" it
    n_scored = n_right = 0
    for t, s in stocks.items():
        rel = returns[t] - average
        if abs(rel) < tol:
            rel = 0.0
        if s["direction"] == "neutral":
            result = None
        else:
            right = rel > 0 if s["direction"] == "long" else rel < 0
            result = "right" if right else "wrong"
            n_scored += 1
            n_right += right
        s["outcome"] = {"real_return": round(returns[t], 6), "vs_average": round(rel, 6),
                        "result": result}

    return {"average_return": round(average, 6), "n_scored": n_scored, "n_right": n_right,
            "hit_rate": round(n_right / n_scored, 4) if n_scored else None,
            "price_days": {"start": start["trading_day"], "end": end["trading_day"]}}


def check_against_pipeline(ev: Events, views: dict) -> int:
    """Cross-check: the pipeline records stock-level q in its pairwise final_view rows.

    Returns how many distinct stocks could be checked (stocks that appear in no
    pairwise row have nothing to compare against).
    """
    checked = set()
    for e in ev.of("final_view"):
        p = e["payload"]
        for side in ("long", "short"):
            t, q = p.get(f"{side}_ticker"), p.get(f"{side}_stock_q")
            if t is None or q is None:
                continue
            if abs(views[t]["q"] - q) > 1e-9:
                raise ValueError(f"{t}: derived q {views[t]['q']} != pipeline final_view q {q}")
            checked.add(t)
    return len(checked)


def write_month_loaders(loaders_path: Path, months_dir: Path, dates: list[str]) -> None:
    """Generate the app's month table (approved: generated, never hand-edited).

    Metro (Expo's bundler) can only bundle require() calls whose path is a
    literal string, so each month needs its own line. Each require only runs
    when its arrow function is called: that is the lazy loading (PRD O6).
    """
    rel = Path(os.path.relpath(months_dir, loaders_path.parent)).as_posix()
    lines = [
        "// AUTO-GENERATED by scripts/mobile/build_mobile_data.py. Do not edit by hand:",
        "// re-run the script instead.",
        "//",
        "// Metro can only bundle require() calls with a literal path, so each month",
        "// gets its own line. A month's JSON is only evaluated when its function is",
        "// called, which is what makes month files lazy (PRD O6).",
        "import type { MonthFile } from './types';",
        "",
        "export const monthLoaders: Record<string, () => MonthFile> = {",
        *[f"  '{d}': () => require('{rel}/{d}.json')," for d in dates],
        "};",
        "",
    ]
    loaders_path.parent.mkdir(parents=True, exist_ok=True)
    loaders_path.write_text("\n".join(lines))


# --------------------------------------------------------------------------- #
# Build
# --------------------------------------------------------------------------- #
def build(input_path: Path, out_dir: Path, skip_prices: bool = False,
          loaders_path: Path | None = None) -> None:
    bt = json.loads(input_path.read_text())
    prices_path = out_dir / "prices.json"
    prices = None
    if not skip_prices:
        if not prices_path.exists():
            raise FileNotFoundError(
                f"{prices_path} not found. Run scripts/mobile/fetch_prices.py first "
                "(or pass --skip-prices to build without the 'were we right?' check).")
        prices = json.loads(prices_path.read_text())
    hold_end = {m["as_of_date"]: m["hold_end"] for m in bt["per_month"]}
    universe = bt["universe"]

    months_index, stats = [], {"openings": 0, "restored": 0, "checked": 0}
    (out_dir / "months").mkdir(parents=True, exist_ok=True)

    for run in bt["embedded_run_logs"]:
        as_of, log = run["as_of_date"], run["log"]
        meta, ev = log["meta"], Events(log["events"])
        floor = meta["config"]["VIEW_SPREAD_FLOOR"]

        stocks_index, stocks_detail, views = {}, {}, {}
        for t in universe:
            view = committed_view(ev, t, floor)
            p1 = phase1_views(ev, t)
            facts = key_facts(view, p1)
            views[t] = view
            stocks_index[t] = {
                **view,
                "label": LABELS[view["direction"]],
                "why": {"owner": why_line_owner(view, p1),
                        "standard": why_line(view, p1, AGENT_NAMES["standard"])},
                "key_facts": facts,  # 0-3 supporting numbers, each with a plain-English sentence
            }
            econ = meta["agent_inputs"]["economist"]
            sector = econ["universe_sector_mapping"][t]
            stocks_detail[t] = {
                "phase1": p1,
                "plain_reasons": plain_reasons(p1, t, sector, econ["sector_stances"].get(sector),
                                               econ["derived_regime"]),
                "debate": debate_thread(ev, t, p1, stats),
                "evidence": evidence(meta, t),
            }

        stats["checked"] += check_against_pipeline(ev, views)

        scorecard = score_month(stocks_index, prices, as_of, hold_end[as_of]) if prices else None

        regime = meta["agent_inputs"]["economist"]["derived_regime"]
        months_index.append({
            "as_of": as_of, "hold_end": hold_end[as_of], "regime": regime,
            "n_debated": sum(1 for v in views.values() if v["debated"]),
            "any_mock": any(e["payload"].get("any_mock") for e in ev.of("run_finished")),
            "scorecard": scorecard,
            "stocks": stocks_index,
        })

        validator = {e["agent"]: {k: e["payload"].get(k) for k in
                                  ("verdict", "hallucination_rate", "n_cited_total", "n_hallucinated", "used_mock")}
                     for e in ev.of("validator_result")}
        month_file = {
            "schema_version": SCHEMA_VERSION, "as_of": as_of, "hold_end": hold_end[as_of],
            "regime": regime, "macro_snapshot": meta["agent_inputs"]["economist"]["macro_snapshot"],
            "stocks": stocks_detail, "validator": validator,
            "warnings": [e["payload"].get("message") for e in log["events"] if e["type"] == "warning"],
            "raw_events": log["events"],  # D6: nothing thrown away
        }
        (out_dir / "months" / f"{as_of}.json").write_text(
            json.dumps(month_file, ensure_ascii=False, separators=(",", ":")))

    # Sizes need the strongest call across ALL months, so they're added last.
    q_max = max(abs(st["q"]) for m in months_index for st in m["stocks"].values())
    for m in months_index:
        for st in m["stocks"].values():
            st["size"] = position_size(st["direction"], st["q"], q_max)

    index = {
        "schema_version": SCHEMA_VERSION,
        "generated_from": str(input_path.relative_to(REPO)) if input_path.is_relative_to(REPO) else str(input_path),
        "portfolio_initials": bt["portfolio_letters"],
        "universe": universe,
        "sectors": bt["embedded_run_logs"][0]["log"]["meta"]["sectors"],
        "agents": AGENTS,
        "agent_names": AGENT_NAMES,
        "round_titles": ROUND_TITLES,
        "labels": LABELS,
        "size_rule": SIZE_RULE,
        "latest": months_index[-1]["as_of"],
        "prices": None if not prices else {k: prices[k] for k in
                                           ("source", "fetched_at", "field", "rule", "note")},
        "scorecard_overall": None,
        "months": months_index,
    }
    if prices:
        scored = sum(m["scorecard"]["n_scored"] for m in months_index)
        right = sum(m["scorecard"]["n_right"] for m in months_index)
        index["scorecard_overall"] = {"n_scored": scored, "n_right": right,
                                      "hit_rate": round(right / scored, 4) if scored else None}
    (out_dir / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2))
    if loaders_path:
        write_month_loaders(loaders_path, out_dir / "months", [m["as_of"] for m in months_index])

    # ---- report ----
    n = sum(len(m["stocks"]) for m in months_index)
    print(f"Wrote {out_dir / 'index.json'} ({(out_dir / 'index.json').stat().st_size / 1024:.1f} KB)")
    for m in months_index:
        f = out_dir / "months" / f"{m['as_of']}.json"
        print(f"Wrote {f.relative_to(REPO) if f.is_relative_to(REPO) else f} ({f.stat().st_size / 1024:.0f} KB)")
    print(f"Checks: {n} stock-months labelled; {stats['checked']} matched the pipeline's final_view q; "
          f"{stats['restored']}/{stats['openings']} truncated openings restored to full text.")
    if prices:
        o = index["scorecard_overall"]
        print(f"Were we right ({prices['source']} prices, fetched {prices['fetched_at']}): "
              f"{o['n_right']}/{o['n_scored']} scored calls right ({o['hit_rate']:.0%}); Holds not scored.")
    else:
        print("Skipped prices: 'were we right?' fields are empty.")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--skip-prices", action="store_true",
                    help="build without prices.json (no 'were we right?' check)")
    ap.add_argument("--loaders", type=Path, default=None,
                    help="where to write month-loaders.generated.ts "
                         "(default: the app's src/data/ when --out is the default)")
    args = ap.parse_args()
    out = args.out.resolve()
    loaders = args.loaders.resolve() if args.loaders else (DEFAULT_LOADERS if out == DEFAULT_OUT else None)
    build(args.input.resolve(), out, skip_prices=args.skip_prices, loaders_path=loaders)
    if loaders:
        print(f"Wrote {loaders.relative_to(REPO) if loaders.is_relative_to(REPO) else loaders}")


if __name__ == "__main__":
    main()
