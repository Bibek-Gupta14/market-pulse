"""Generates 3 days of realistic mock 1-minute OHLCV stock data using Pandas."""

import numpy as np
import pandas as pd

SYMBOL_START_PRICE = 1500.0
TRADING_START_HOUR = 9
TRADING_START_MINUTE = 15
TRADING_END_HOUR = 15
TRADING_END_MINUTE = 30
DAYS = 3
SEED = 42


def _trading_minutes_for_day(day: pd.Timestamp) -> pd.DatetimeIndex:
    start = day.replace(hour=TRADING_START_HOUR, minute=TRADING_START_MINUTE, second=0, microsecond=0)
    end = day.replace(hour=TRADING_END_HOUR, minute=TRADING_END_MINUTE, second=0, microsecond=0)
    return pd.date_range(start=start, end=end, freq="1min")


def generate_mock_ohlcv(days: int = DAYS, seed: int = SEED) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    today = pd.Timestamp.now().normalize()
    all_days = pd.bdate_range(end=today, periods=days)

    rows = []
    last_close = SYMBOL_START_PRICE

    for day in all_days:
        minutes = _trading_minutes_for_day(day)
        n = len(minutes)

        # Random walk of returns with a small intraday volatility clustering effect.
        returns = rng.normal(loc=0.0, scale=0.0006, size=n)
        volatility_shock = rng.normal(loc=0.0, scale=0.0004, size=n).cumsum() * 0.05
        returns = returns + volatility_shock

        closes = last_close * np.cumprod(1 + returns)
        opens = np.concatenate([[last_close], closes[:-1]])

        high_wick = np.abs(rng.normal(loc=0.0005, scale=0.0004, size=n))
        low_wick = np.abs(rng.normal(loc=0.0005, scale=0.0004, size=n))
        highs = np.maximum(opens, closes) * (1 + high_wick)
        lows = np.minimum(opens, closes) * (1 - low_wick)

        base_volume = rng.integers(500, 3000, size=n)
        volume_spikes = rng.choice([1, 1, 1, 1, 6, 10], size=n)
        volumes = base_volume * volume_spikes

        day_df = pd.DataFrame(
            {
                "time": minutes,
                "open": opens,
                "high": highs,
                "low": lows,
                "close": closes,
                "volume": volumes.astype(int),
            }
        )
        rows.append(day_df)
        last_close = closes[-1]

    df = pd.concat(rows, ignore_index=True)
    df[["open", "high", "low", "close"]] = df[["open", "high", "low", "close"]].round(2)
    return df


def aggregate_to_30min(df: pd.DataFrame) -> pd.DataFrame:
    indexed = df.set_index("time")
    agg = indexed.resample("30min").agg(
        {
            "open": "first",
            "high": "max",
            "low": "min",
            "close": "last",
            "volume": "sum",
        }
    )
    # Buckets at the edges of each trading session (market open/close) only
    # capture a few 1-minute bars instead of a full 30, so their volume is
    # not comparable to a normal bar - drop them to keep volume statistics
    # (and anything built on them, like the anomaly detector) meaningful.
    bar_counts = indexed["close"].resample("30min").count()
    agg = agg.loc[bar_counts >= 25]
    agg = agg.dropna(subset=["open"])
    agg = agg.reset_index()
    return agg


if __name__ == "__main__":
    mock_df = generate_mock_ohlcv()
    print(mock_df.head())
    print(f"Generated {len(mock_df)} 1-minute bars across {DAYS} days.")
