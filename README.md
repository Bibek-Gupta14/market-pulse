# Market Pulse

### An Editorial Intraday Trading & Financial Intelligence Dashboard

Market Pulse is a full-stack financial intelligence dashboard that visualizes simulated
intraday stock market activity in a minimalist, warm-parchment editorial interface,
and generates a transparent **BUY / SELL / HOLD** trade signal from classic
technical-analysis indicators. It pairs a FastAPI backend with a React
frontend built around the TradingView `lightweight-charts` library, using
configurable live polling (defaulting to 5 seconds, with `2s / 5s / 15s / 30s / Paused`
options and automatic pause when the browser tab is hidden).

## Key Features

1. **Unified Portfolio Performance Summary** — Cohesive horizontal summary bar
   featuring Net P&L Today as the hero metric alongside ROI%, Deployed Capital,
   Realised P&L, and Unrealised P&L.
2. **Interactive Candlestick Chart** — 30-minute OHLCV candles rendered with
   `lightweight-charts` on a parchment canvas, with a live price ticker, %-change
   indicator, **`1H / 4H / 1D / 1W / 1M`** range selectors, and a live crosshair OHLCV
   + execution tooltip readout.
3. **Trade Execution Markers** — Buy/Sell markers plotted directly on the
   chart at their exact time and price, merged and capped so the chart stays
   readable as new trades arrive.
4. **Editorial AI Insights & Trade Signal** — A rule-based BUY/SELL/HOLD recommendation
   with confidence %, indicator agreement count, volume regime status (Z-score),
   and structured research rows for five classic indicators (RSI, MACD, 20-period
   SMA trend, Bollinger Bands, and 10-bar price momentum). See [How the Trade Signal
   Works](#how-the-trade-signal-works) below.
5. **Analytics, Risk & Ledgers** — Dedicated views and collapsible panels for
   **Trade History** (with live mark-to-market delta), **Market Analytics & Risk Metrics**
   (period range, 30m return volatility, max closing drawdown, volume ratio), and
   **Historical P&L Trajectory** (observed session P&L curve and snapshot log).
6. **Configurable Live Polling & Help Guide** — Header controls for **`2s / 5s / 15s / 30s / Paused`**
   refresh cadence, manual refresh, tab-visibility auto-pause, and a built-in **?**
   methodology modal.

## How the Trade Signal Works

The signal is **deliberately rule-based, not a trained machine-learning
model** — every decision can be traced back to a specific number. This is a
conscious design choice: a transparent system you can explain line-by-line
is more defensible, and arguably more useful, than a black box for a
demonstration of this scope.

Five indicators are computed from the live price series on every poll
(`backend/indicators.py`), and each casts one vote:

| Indicator | Signal source | Bullish vote | Bearish vote |
|---|---|---|---|
| RSI (14) | Relative Strength Index | RSI < 30 (oversold) | RSI > 70 (overbought) |
| MACD (12/26/9) | EMA crossover histogram | Histogram > 0 | Histogram < 0 |
| Trend | Price vs. 20-period SMA | Price above SMA | Price below SMA |
| Bollinger Bands (20, 2σ) | Price vs. volatility bands | At/below lower band | At/above upper band |
| Momentum | % change over 10 candles | Up ≥ 0.5% | Down ≤ -0.5% |

The votes are summed into a net score; a clear majority (±2 of 5) calls
**BUY** or **SELL**, anything closer to even is **HOLD**. The displayed
confidence % is simply how strongly the indicators agree. A statistical
(Z-score based) volume-anomaly check acts as an independent veto: if the
current volume is more than 2 standard deviations from normal, the signal
is forced to **HOLD** regardless of the indicator votes, since erratic
volume makes short-term technical signals unreliable.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS v4, `lightweight-charts`, Axios
- **Backend:** FastAPI, Pandas, NumPy
- **Data:** Fully synthetic/mocked market data generated at startup — no
  external market data provider or API key required

## Project Structure

```
market-pulse/
├── backend/
│   ├── data_generator.py   # Generates mock 1-min OHLCV data, aggregates to 30-min bars
│   ├── indicators.py       # RSI, MACD, SMA, Bollinger Bands (pure pandas/numpy)
│   └── main.py             # FastAPI app and all /api routes
└── frontend/
    └── src/
        ├── api.js                        # Axios client for backend endpoints
        ├── App.jsx                       # Responsive editorial layout & tab routing
        ├── index.css                     # Parchment theme tokens & typography
        ├── context/
        │   ├── LastUpdatedContext.jsx    # Shared "last updated" freshness indicator
        │   └── MarketDataContext.jsx     # Shared configurable polling & session P&L history
        ├── utils/
        │   └── marketMath.js             # INR/time formatting & derived risk metrics
        └── components/
            ├── Header.jsx                # Top navigation, refresh rate selector & clock
            ├── HelpModal.jsx             # "Reading Market Pulse" methodology modal
            ├── PortfolioSummary.jsx      # Unified Net P&L, ROI, capital & breakdown bar
            ├── CandlestickChart.jsx      # Chart, range selectors, tooltips & trade markers
            ├── AIInsights.jsx            # Editorial trade signal & 5-factor research notes
            ├── TradeHistoryPanel.jsx     # Execution blotter & mark-to-market table
            ├── AnalyticsRiskPanel.jsx    # Volatility, drawdown, volume & technical levels
            ├── HistoricalPnLPanel.jsx    # Observed session P&L sparkline & snapshot log
            ├── CollapsibleSection.jsx    # Expandable wrapper for supporting panels
            └── StatusCard.jsx            # Shared error/skeleton UI
```

## API Reference

| Endpoint | Returns |
|---|---|
| **`GET /api/30min-data`** | 30-minute OHLCV candle array |
| **`GET /api/trades`** | Recent buy/sell trade executions |
| **`GET /api/pnl`** | Realised, unrealised P&L and ROI% |
| **`GET /api/insights`** | Trend summary, trade signal, confidence, and the full indicator breakdown |

## Setup & Installation

### Backend

```bash
cd backend
pip install fastapi uvicorn pandas numpy
```

### Frontend

```bash
cd frontend
npm install
```

## Running the Project

Start the backend (FastAPI, port 8000):

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Start the frontend (Vite dev server, port 5173):

```bash
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser. The backend must be
running on port 8000 for the dashboard to load data.

## Scope & Limitations

Built as a focused demonstration, not a production trading system:

- Market data is entirely synthetic (a seeded random walk), not a real feed.
- The trade signal is classical technical analysis, not a trained predictive
  model — see [How the Trade Signal Works](#how-the-trade-signal-works).
- No persistence layer, authentication, or multi-symbol support.
- State (P&L, open trades) lives in backend memory and resets on restart.

---

Developed by: **Bibek Gupta**
