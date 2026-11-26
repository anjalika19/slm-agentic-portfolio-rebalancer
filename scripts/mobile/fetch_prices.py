"""Fetch REAL month-end prices with yfinance for the app's "were we right?" check.

Run once; the output is committed so the app works offline (PRD D4).
This script only downloads and records prices. All returns and scoring are
derived in build_mobile_data.py, so derivations stay in one place.

Rules (approved):
* Adjusted close (yfinance auto_adjust=True: splits and dividends accounted for).
* A month-end price = the last trading day's close ON OR BEFORE that date
  (e.g. 2024-03-31 was a Sunday -> Thu 2024-03-28; Good Friday was a holiday).

Important caveat, also shown in the app: the agents reasoned over a SYNTHETIC
market (real tickers, made-up prices). These are real prices, so the check
illustrates the feature; it is not an evaluation of the agents.

Needs: yfinance (pinned in requirements.txt). Run with the project's venv:
    .venv/bin/python scripts/mobile/fetch_prices.py
"""

from __future__ import annotations

import argparse
import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import yfinance as yf

REPO = Path(__file__).resolve().parents[2]
DEFAULT_INPUT = REPO / "examples" / "backtest_example_2024-01-31_2024-06-30.json"
DEFAULT_OUT = REPO / "mobile" / "assets" / "data" / "prices.json"


def needed_dates(backtest: dict) -> list[str]:
    """Every rebalance date plus every holding-period end."""
    dates = {m["as_of_date"] for m in backtest["per_month"]} | {m["hold_end"] for m in backtest["per_month"]}
    return sorted(dates)


def fetch(input_path: Path, out_path: Path) -> None:
    bt = json.loads(input_path.read_text())
    tickers: list[str] = bt["universe"]
    dates = needed_dates(bt)

    # Pad the window: a week before the first date (so "on or before" always
    # finds a trading day) and one day after the last (yfinance's end is exclusive).
    start = date.fromisoformat(dates[0]) - timedelta(days=10)
    end = date.fromisoformat(dates[-1]) + timedelta(days=1)

    df = yf.download(tickers, start=start.isoformat(), end=end.isoformat(),
                     auto_adjust=True, progress=False)
    if df is None or df.empty:
        raise RuntimeError("yfinance returned no data (network issue or Yahoo change?)")
    close = df["Close"]  # one column per ticker
    missing_cols = [t for t in tickers if t not in close.columns]
    if missing_cols:
        raise RuntimeError(f"yfinance returned no prices for {missing_cols}")

    month_end = {}
    for d in dates:
        upto = close.loc[:d].dropna(how="any")  # rows on/before d where every ticker has a price
        if upto.empty:
            raise RuntimeError(f"No trading day with prices for all tickers on or before {d}")
        row = upto.iloc[-1]
        month_end[d] = {
            "trading_day": upto.index[-1].date().isoformat(),
            "close": {t: round(float(row[t]), 4) for t in tickers},
        }

    out = {
        "source": "yfinance",
        "yfinance_version": yf.__version__,
        "fetched_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "field": "adjusted close (auto_adjust=True)",
        "rule": "last trading day's close on or before each date",
        "note": "Real prices. The agents reasoned over a synthetic market, so this "
                "illustrates the feature and is not an evaluation of the agents.",
        "tickers": tickers,
        "month_end": month_end,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out, indent=2))

    print(f"Wrote {out_path.relative_to(REPO) if out_path.is_relative_to(REPO) else out_path}")
    for d, v in month_end.items():
        shifted = "" if v["trading_day"] == d else f"  (uses {v['trading_day']})"
        print(f"  {d}{shifted}: " + "  ".join(f"{t} {p:.2f}" for t, p in v["close"].items()))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = ap.parse_args()
    fetch(args.input.resolve(), args.out.resolve())


if __name__ == "__main__":
    main()
