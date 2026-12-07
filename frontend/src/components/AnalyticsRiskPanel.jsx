import { useMemo } from 'react'
import { useMarketData } from '../context/MarketDataContext'
import { computeMarketMetrics, formatINR } from '../utils/marketMath'
import { ErrorCard, SkeletonBlock } from './StatusCard'

function MetricCell({ label, value, sub, tone = 'neutral' }) {
  const toneClass =
    tone === 'up'
      ? 'text-[#28794C]'
      : tone === 'down'
        ? 'text-[#C94C43]'
        : 'text-[#29231D]'

  return (
    <div className="flex flex-col justify-between border border-[#C9BEAC] bg-[#E9E0D0]/40 p-4 rounded">
      <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
        {label}
      </span>
      <span className={`tabular-nums mt-2 text-lg font-semibold ${toneClass}`}>{value}</span>
      {sub && <span className="tabular-nums mt-1 text-[11px] text-[#766B5B]">{sub}</span>}
    </div>
  )
}

export default function AnalyticsRiskPanel() {
  const { candles, insights, error, isLoading, refreshNow } = useMarketData()

  const metrics = useMemo(() => computeMarketMetrics(candles), [candles])

  if (error && !metrics) {
    return <ErrorCard message={error} onRetry={refreshNow} />
  }

  if (isLoading && !metrics) {
    return <SkeletonBlock className="h-44 w-full" />
  }

  if (!metrics) return null

  const ind = insights?.indicators
  const volumeRatio = metrics.avgVolume > 0 ? metrics.latestVolume / metrics.avgVolume : 1

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
          Market Analytics &amp; Risk Profile ({metrics.barCount} × 30m Sessions)
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCell
            label="Period Range (Low – High)"
            value={`${formatINR(metrics.sessionLow)} – ${formatINR(metrics.sessionHigh)}`}
            sub={`Spread: ${formatINR(metrics.rangeAmt)} (${metrics.rangePct.toFixed(2)}%)`}
          />
          <MetricCell
            label="30m Return Volatility (σ)"
            value={`${metrics.barVolatilityPct.toFixed(3)}%`}
            sub={`Period return: ${metrics.periodReturnPct >= 0 ? '+' : ''}${metrics.periodReturnPct.toFixed(2)}%`}
            tone={metrics.periodReturnPct >= 0 ? 'up' : 'down'}
          />
          <MetricCell
            label="Max Closing Drawdown"
            value={`-${metrics.maxDrawdownPct.toFixed(2)}%`}
            sub={`Breadth: ${metrics.bullishBars} bullish / ${metrics.bearishBars} bearish`}
            tone="down"
          />
          <MetricCell
            label="Volume Regime"
            value={`${volumeRatio.toFixed(2)}× avg`}
            sub={`Avg: ${Math.round(metrics.avgVolume).toLocaleString('en-IN')} · Z: ${
              insights ? insights.volume_z_score.toFixed(2) : '—'
            }`}
            tone={insights?.volume_anomaly ? 'down' : 'neutral'}
          />
        </div>
      </div>

      {ind && (
        <div className="border-t border-[#C9BEAC] pt-4">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
            Reference Technical Levels
          </p>
          <div className="tabular-nums grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-2.5">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                RSI (14)
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#29231D]">
                {ind.rsi.toFixed(1)}
              </span>
            </div>
            <div className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-2.5">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                SMA (20)
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#29231D]">
                {formatINR(ind.sma_20)}
              </span>
            </div>
            <div className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-2.5">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                MACD Hist
              </span>
              <span
                className={`mt-1 block text-sm font-semibold ${
                  ind.macd_histogram >= 0 ? 'text-[#28794C]' : 'text-[#C94C43]'
                }`}
              >
                {ind.macd_histogram >= 0 ? '+' : ''}
                {ind.macd_histogram.toFixed(3)}
              </span>
            </div>
            <div className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-2.5">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                BB Upper
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#29231D]">
                {formatINR(ind.bollinger_upper)}
              </span>
            </div>
            <div className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-2.5">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                BB Middle
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#29231D]">
                {formatINR(ind.bollinger_middle)}
              </span>
            </div>
            <div className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-2.5">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                BB Lower
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#29231D]">
                {formatINR(ind.bollinger_lower)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
