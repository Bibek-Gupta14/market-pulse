"""FastAPI backend serving mock OHLCV, trade, P&L, and AI-insight data for the trading dashboard."""

import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from data_generator import aggregate_to_30min, generate_mock_ohlcv
from indicators import bollinger_bands, macd, rsi, sma

app = FastAPI(title="Intraday Trading Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_ohlcv_1min = generate_mock_ohlcv()
_ohlcv_30min = aggregate_to_30min(_ohlcv_1min).reset_index(drop=True)

# The mock data spans 3 trading days, each separated by a large overnight gap.
# lightweight-charts lays candles out proportionally to real elapsed time, so
# those gaps would compress all the actual trading activity into a sliver at
# one edge of the chart (every marker visually landing "in the same place").
# To avoid that, every bar gets an evenly-spaced synthetic "session time"
# instead of its real calendar timestamp, purely for charting purposes.
_BASE_EPOCH = 1_700_000_000
_BAR_INTERVAL_SECONDS = 1800
_ohlcv_30min["seq_time"] = _BASE_EPOCH + _ohlcv_30min.index * _BAR_INTERVAL_SECONDS

# Mutable "live" state: nudged on every request so repeated polling shows
# numbers actually drifting, instead of returning byte-identical mock data.
_live_state = {
    "price": float(_ohlcv_30min["close"].iloc[-1]),
    "realized": 4200.0,
    "unrealized": 1800.0,
    "trades": [],
}


def _seed_trades() -> list[dict]:
    rng = np.random.default_rng(7)
    sample = _ohlcv_30min.sample(n=min(10, len(_ohlcv_30min)), random_state=7).sort_values("seq_time")
    trades = []
    for _, row in sample.iterrows():
        trade_type = rng.choice(["buy", "sell"])
        price = round(float(rng.uniform(row["low"], row["high"])), 2)
        trades.append(
            {
                "time": int(row["seq_time"]),
                "price": price,
                "type": trade_type,
                "size": int(rng.integers(10, 200)),
            }
        )
    return trades


_live_state["trades"] = _seed_trades()


def _candles_to_json(df: pd.DataFrame) -> list[dict]:
    # `df` still carries the original real-calendar "time" column alongside
    # "seq_time" (see note above) - select seq_time first, then rename, so
    # the two never collide into a duplicate "time" column.
    out = df[["seq_time", "open", "high", "low", "close", "volume"]].rename(columns={"seq_time": "time"})
    return out.to_dict(orient="records")


@app.get("/api/30min-data")
def get_30min_data():
    rng = np.random.default_rng()
    drift = rng.normal(loc=0.0, scale=0.0008)
    _live_state["price"] = round(_live_state["price"] * (1 + drift), 2)

    df = _ohlcv_30min.copy()
    last_idx = df.index[-1]
    live_close = _live_state["price"]
    df.loc[last_idx, "close"] = live_close
    df.loc[last_idx, "high"] = max(df.loc[last_idx, "high"], live_close)
    df.loc[last_idx, "low"] = min(df.loc[last_idx, "low"], live_close)
    return _candles_to_json(df)


_MAX_LIVE_TRADES = 8
_RECENT_BUCKET_COUNT = 5


@app.get("/api/trades")
def get_trades():
    rng = np.random.default_rng()
    if rng.random() < 0.5:
        # Spread new live trades across the last few candle buckets instead of
        # always reusing the previous trade's timestamp, which stacked every
        # new marker on the exact same spot on the chart.
        recent_times = _ohlcv_30min["seq_time"].tail(_RECENT_BUCKET_COUNT)
        bucket_time = int(recent_times.iloc[int(rng.integers(0, len(recent_times)))])
        new_trade = {
            "time": bucket_time,
            "price": round(_live_state["price"] * (1 + rng.normal(0, 0.0015)), 2),
            "type": str(rng.choice(["buy", "sell"])),
            "size": int(rng.integers(10, 200)),
        }
        _live_state["trades"] = [*_live_state["trades"][-(_MAX_LIVE_TRADES - 1):], new_trade]
        _live_state["trades"].sort(key=lambda t: t["time"])
    return _live_state["trades"]


@app.get("/api/pnl")
def get_pnl():
    rng = np.random.default_rng()
    _live_state["realized"] += float(rng.normal(0, 150))
    _live_state["unrealized"] += float(rng.normal(0, 200))
    invested = 100000.0
    roi_percentage = round((_live_state["realized"] + _live_state["unrealized"]) / invested * 100, 2)
    return {
        "realized": round(_live_state["realized"], 2),
        "unrealized": round(_live_state["unrealized"], 2),
        "roi_percentage": roi_percentage,
    }


_BUY_THRESHOLD_PCT = 0.5
_SELL_THRESHOLD_PCT = -0.5
_SIGNAL_VOTE_THRESHOLD = 2  # net votes (out of 5 indicators) needed to call BUY/SELL


@app.get("/api/insights")
def get_insights():
    rng = np.random.default_rng()
    # Reflect the live-ticked price in every indicator, not just the stale
    # candle close, so RSI/MACD/Bollinger all react to the same live price
    # shown on the chart.
    closes = _ohlcv_30min["close"].copy()
    closes.iloc[-1] = _live_state["price"]
    volumes = _ohlcv_30min["volume"]

    live_price = _live_state["price"]
    reference_price = float(closes.iloc[-10])
    change_pct = (live_price - reference_price) / reference_price * 100
    trend = "bullish" if change_pct >= 0 else "bearish"
    summary = (
        f"Price action over the last session shows a {trend} trend, "
        f"with the latest close at {live_price:.2f} compared to "
        f"{reference_price:.2f} ten candles prior."
    )

    mean_vol = volumes.mean()
    std_vol = volumes.std()
    # Simulates the current (still-forming) candle's volume fluctuating live:
    # normal range most of the time, with an occasional genuine spike - not a
    # wide uniform range that would cross the anomaly threshold on every
    # other poll and make the detector meaningless.
    is_spike = rng.random() < 0.15
    volume_multiplier = rng.uniform(2.0, 3.2) if is_spike else rng.uniform(0.7, 1.3)
    latest_vol = volumes.iloc[-1] * volume_multiplier
    z_score = (latest_vol - mean_vol) / std_vol if std_vol > 0 else 0.0
    volume_anomaly = bool(abs(z_score) > 2)

    # --- Technical indicators (classic, explainable TA - no trained model) ---
    rsi_value = rsi(closes)
    macd_line, macd_signal, macd_hist = macd(closes)
    sma_20 = sma(closes, 20)
    bb_upper, bb_middle, bb_lower = bollinger_bands(closes)

    votes = []  # (indicator name, vote in {-1, 0, +1}, human-readable label)

    if rsi_value < 30:
        votes.append(("RSI", 1, f"RSI {rsi_value:.0f} is oversold"))
    elif rsi_value > 70:
        votes.append(("RSI", -1, f"RSI {rsi_value:.0f} is overbought"))
    else:
        votes.append(("RSI", 0, f"RSI {rsi_value:.0f} is neutral"))

    if macd_hist > 0:
        votes.append(("MACD", 1, "MACD is in a bullish crossover"))
    elif macd_hist < 0:
        votes.append(("MACD", -1, "MACD is in a bearish crossover"))
    else:
        votes.append(("MACD", 0, "MACD is flat"))

    if live_price > sma_20:
        votes.append(("Trend", 1, "Price is above its 20-period average"))
    else:
        votes.append(("Trend", -1, "Price is below its 20-period average"))

    if live_price <= bb_lower:
        votes.append(("Bollinger", 1, "Price is at the lower Bollinger Band"))
    elif live_price >= bb_upper:
        votes.append(("Bollinger", -1, "Price is at the upper Bollinger Band"))
    else:
        votes.append(("Bollinger", 0, "Price is within its Bollinger Bands"))

    if change_pct >= _BUY_THRESHOLD_PCT:
        votes.append(("Momentum", 1, f"up {change_pct:.2f}% over 10 candles"))
    elif change_pct <= _SELL_THRESHOLD_PCT:
        votes.append(("Momentum", -1, f"down {abs(change_pct):.2f}% over 10 candles"))
    else:
        votes.append(("Momentum", 0, f"flat ({change_pct:+.2f}% over 10 candles)"))

    net_score = sum(v for _, v, _ in votes)
    max_score = len(votes)
    confidence = round(abs(net_score) / max_score * 100, 1)
    bullish_labels = [label for _, v, label in votes if v > 0]
    bearish_labels = [label for _, v, label in votes if v < 0]

    if volume_anomaly:
        signal = "HOLD"
        signal_reason = (
            f"Volume is {abs(z_score):.1f} standard deviations from normal - "
            "wait for the spike to settle before acting."
        )
    elif net_score >= _SIGNAL_VOTE_THRESHOLD:
        signal = "BUY"
        signal_reason = f"{len(bullish_labels)}/{max_score} indicators agree: " + ", ".join(bullish_labels) + "."
    elif net_score <= -_SIGNAL_VOTE_THRESHOLD:
        signal = "SELL"
        signal_reason = f"{len(bearish_labels)}/{max_score} indicators agree: " + ", ".join(bearish_labels) + "."
    else:
        signal = "HOLD"
        signal_reason = (
            f"Indicators are split ({len(bullish_labels)} bullish, {len(bearish_labels)} bearish "
            f"of {max_score}) - no clear majority."
        )

    return {
        "summary": summary,
        "volume_anomaly": volume_anomaly,
        "volume_z_score": round(float(z_score), 2),
        "signal": signal,
        "signal_reason": signal_reason,
        "signal_confidence": confidence,
        "price_change_pct": round(float(change_pct), 2),
        "indicators": {
            "rsi": round(rsi_value, 1),
            "macd": round(macd_line, 3),
            "macd_signal": round(macd_signal, 3),
            "macd_histogram": round(macd_hist, 3),
            "sma_20": round(sma_20, 2),
            "bollinger_upper": round(bb_upper, 2),
            "bollinger_middle": round(bb_middle, 2),
            "bollinger_lower": round(bb_lower, 2),
            "votes": [{"name": name, "verdict": verdict, "label": label} for name, verdict, label in votes],
        },
    }
