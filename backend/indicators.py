"""Classic technical-analysis indicators used to build the trade signal.

Pure pandas/numpy implementations - no external TA library, no trained
model. Each function takes a closing-price series and returns the latest
value(s), so callers can combine them into a single weighted signal.
"""

import numpy as np
import pandas as pd


def rsi(closes: pd.Series, period: int = 14) -> float:
    delta = closes.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.rolling(period).mean()
    avg_loss = loss.rolling(period).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    rsi_series = 100 - (100 / (1 + rs))
    latest = rsi_series.iloc[-1]
    return float(latest) if not pd.isna(latest) else 50.0


def ema(closes: pd.Series, span: int) -> pd.Series:
    return closes.ewm(span=span, adjust=False).mean()


def macd(closes: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9) -> tuple[float, float, float]:
    macd_line = ema(closes, fast) - ema(closes, slow)
    signal_line = ema(macd_line, signal)
    histogram = macd_line - signal_line
    return float(macd_line.iloc[-1]), float(signal_line.iloc[-1]), float(histogram.iloc[-1])


def sma(closes: pd.Series, period: int) -> float:
    value = closes.rolling(period).mean().iloc[-1]
    return float(value) if not pd.isna(value) else float(closes.iloc[-1])


def bollinger_bands(closes: pd.Series, period: int = 20, num_std: float = 2.0) -> tuple[float, float, float]:
    rolling_mean = closes.rolling(period).mean()
    rolling_std = closes.rolling(period).std()
    upper = (rolling_mean + num_std * rolling_std).iloc[-1]
    middle = rolling_mean.iloc[-1]
    lower = (rolling_mean - num_std * rolling_std).iloc[-1]
    if pd.isna(middle):
        fallback = float(closes.iloc[-1])
        return fallback, fallback, fallback
    return float(upper), float(middle), float(lower)
