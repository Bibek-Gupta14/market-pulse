export const CAPITAL_DEPLOYED = 100000

export function formatINR(value, { signed = false, decimals = 2 } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const absFormatted = Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  if (signed) {
    const sign = value > 0 ? '+' : value < 0 ? '-' : ''
    return `${sign}₹${absFormatted}`
  }
  return value < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`
}

export function formatCandleTime(epochSeconds) {
  if (!epochSeconds) return '—'
  const d = new Date(epochSeconds * 1000)
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function formatCandleDateTime(epochSeconds) {
  if (!epochSeconds) return '—'
  const d = new Date(epochSeconds * 1000)
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

/**
 * Derives real market analytics and risk metrics strictly from the live
 * OHLCV candle array returned by /api/30min-data.
 */
export function computeMarketMetrics(candles) {
  if (!candles || candles.length === 0) return null

  const first = candles[0]
  const latest = candles[candles.length - 1]
  let sessionHigh = -Infinity
  let sessionLow = Infinity
  let totalVolume = 0
  let bullishBars = 0
  let bearishBars = 0

  for (const c of candles) {
    if (c.high > sessionHigh) sessionHigh = c.high
    if (c.low < sessionLow) sessionLow = c.low
    totalVolume += c.volume
    if (c.close >= c.open) bullishBars += 1
    else bearishBars += 1
  }

  const returns = []
  for (let i = 1; i < candles.length; i++) {
    const prev = candles[i - 1].close
    if (prev > 0) {
      returns.push((candles[i].close - prev) / prev)
    }
  }

  const meanReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0
  const variance =
    returns.length > 1
      ? returns.reduce((acc, r) => acc + (r - meanReturn) ** 2, 0) / (returns.length - 1)
      : 0
  const barVolatilityPct = Math.sqrt(variance) * 100

  // Max drawdown across closing prices
  let peak = candles[0].close
  let maxDrawdownPct = 0
  for (const c of candles) {
    if (c.close > peak) peak = c.close
    const dd = peak > 0 ? ((peak - c.close) / peak) * 100 : 0
    if (dd > maxDrawdownPct) maxDrawdownPct = dd
  }

  const periodReturnPct = first.open > 0 ? ((latest.close - first.open) / first.open) * 100 : 0
  const avgVolume = totalVolume / candles.length
  const rangeAmt = sessionHigh - sessionLow
  const rangePct = sessionLow > 0 ? (rangeAmt / sessionLow) * 100 : 0

  return {
    barCount: candles.length,
    sessionHigh,
    sessionLow,
    rangeAmt,
    rangePct,
    periodReturnPct,
    avgVolume,
    latestVolume: latest.volume,
    bullishBars,
    bearishBars,
    barVolatilityPct,
    maxDrawdownPct,
  }
}
