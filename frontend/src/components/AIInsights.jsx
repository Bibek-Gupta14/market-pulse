import { useMarketData } from '../context/MarketDataContext'
import { formatINR } from '../utils/marketMath'
import { ErrorCard, SkeletonBlock } from './StatusCard'

const SIGNAL_STYLES = {
  BUY: {
    symbol: '▲',
    label: 'BUY',
    text: 'text-[#28794C]',
    border: 'border-[#28794C]/45',
    bg: 'bg-[#28794C]/8',
  },
  SELL: {
    symbol: '▼',
    label: 'SELL',
    text: 'text-[#C94C43]',
    border: 'border-[#C94C43]/45',
    bg: 'bg-[#C94C43]/8',
  },
  HOLD: {
    symbol: '■',
    label: 'HOLD',
    text: 'text-[#A68A58]',
    border: 'border-[#A68A58]/50',
    bg: 'bg-[#A68A58]/10',
  },
}

const VERDICT_META = {
  1: { label: 'Bullish', color: 'text-[#28794C]', border: 'border-[#28794C]/35 bg-[#28794C]/8' },
  '-1': { label: 'Bearish', color: 'text-[#C94C43]', border: 'border-[#C94C43]/35 bg-[#C94C43]/8' },
  0: { label: 'Neutral', color: 'text-[#766B5B]', border: 'border-[#C9BEAC] bg-[#E9E0D0]/60' },
}

function getIndicatorReading(name, insights) {
  const ind = insights.indicators
  if (!ind) return '—'
  switch (name) {
    case 'RSI':
      return `RSI(14): ${ind.rsi.toFixed(1)}`
    case 'MACD':
      return `Hist: ${ind.macd_histogram >= 0 ? '+' : ''}${ind.macd_histogram.toFixed(3)} · Line: ${ind.macd.toFixed(3)}`
    case 'Trend':
      return `SMA(20): ${formatINR(ind.sma_20)}`
    case 'Bollinger':
      return `${formatINR(ind.bollinger_lower)} – ${formatINR(ind.bollinger_upper)}`
    case 'Momentum':
      return `10-bar: ${insights.price_change_pct >= 0 ? '+' : ''}${insights.price_change_pct.toFixed(2)}%`
    default:
      return '—'
  }
}

export default function AIInsights({ detailed = false }) {
  const { insights, error, refreshNow } = useMarketData()

  if (error && !insights) {
    return (
      <section aria-label="AI Insights and Trade Signal">
        <ErrorCard message={error} onRetry={refreshNow} />
      </section>
    )
  }

  if (!insights) {
    return (
      <section className="rounded-md border border-[#C9BEAC] bg-[#F3EBDD] p-6">
        <SkeletonBlock className="h-6 w-48" />
        <SkeletonBlock className="mt-4 h-32 w-full" />
      </section>
    )
  }

  const signalStyle = SIGNAL_STYLES[insights.signal] ?? SIGNAL_STYLES.HOLD
  const votes = insights.indicators?.votes ?? []
  const bullishCount = votes.filter((v) => v.verdict > 0).length
  const bearishCount = votes.filter((v) => v.verdict < 0).length
  const neutralCount = votes.filter((v) => v.verdict === 0).length

  const agreementHeadline =
    insights.signal === 'BUY'
      ? `${bullishCount} of ${votes.length} indicators bullish`
      : insights.signal === 'SELL'
        ? `${bearishCount} of ${votes.length} indicators bearish`
        : `${bullishCount} bullish · ${bearishCount} bearish · ${neutralCount} neutral`

  return (
    <section
      aria-label="AI Insights and Trade Signals"
      className="rounded-md border border-[#C9BEAC] bg-[#F3EBDD]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9BEAC] px-5 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
            Research Note · Technical Signal Engine
          </p>
          <h2 className="font-editorial mt-0.5 text-2xl text-[#29231D]">
            AI Insights &amp; Market Synthesis
          </h2>
        </div>

        {/* Volume regime pill */}
        <span
          className={`inline-flex items-center gap-2 rounded border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] ${
            insights.volume_anomaly
              ? 'border-[#C94C43]/40 bg-[#C94C43]/8 text-[#C94C43]'
              : 'border-[#28794C]/35 bg-[#28794C]/8 text-[#28794C]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              insights.volume_anomaly ? 'bg-[#C94C43]' : 'bg-[#28794C]'
            }`}
          />
          {insights.volume_anomaly
            ? `Volume Anomaly (Z = ${insights.volume_z_score.toFixed(2)})`
            : `Markets Normal (Z = ${insights.volume_z_score.toFixed(2)})`}
        </span>
      </div>

      {/* Main Split: Editorial Callout + Market Summary | Five Indicator Research Rows */}
      <div
        key={insights.signal + insights.volume_z_score}
        className="flash-on-update grid grid-cols-1 divide-y divide-[#C9BEAC] lg:grid-cols-12 lg:divide-x lg:divide-y-0"
      >
        {/* Left Column: Trade Signal + Confidence + Editorial Summary */}
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C9BEAC]/70 pb-5">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
                Primary Trade Call
              </span>
              <div className="mt-2 flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-base font-bold tracking-[0.08em] ${signalStyle.border} ${signalStyle.bg} ${signalStyle.text}`}
                >
                  <span>{signalStyle.symbol}</span>
                  <span>{signalStyle.label}</span>
                </span>
                <div className="tabular-nums flex flex-col">
                  <span className="text-sm font-semibold text-[#29231D]">
                    {insights.signal_confidence.toFixed(0)}% Confidence
                  </span>
                  <span className="text-xs text-[#766B5B]">{agreementHeadline}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
                Session Commentary
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#29231D]">
                {insights.summary}
              </p>
            </div>

            <div className="rounded border border-[#C9BEAC] bg-[#E9E0D0]/55 px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#766B5B]">
                Signal Rationale
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#29231D]/90">
                {insights.signal_reason}
              </p>
            </div>
          </div>

          {detailed && insights.indicators && (
            <div className="tabular-nums grid grid-cols-3 gap-3 border-t border-[#C9BEAC]/70 pt-4 text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                  MACD / Signal
                </span>
                <span className="mt-0.5 block font-semibold text-[#29231D]">
                  {insights.indicators.macd.toFixed(3)} / {insights.indicators.macd_signal.toFixed(3)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                  BB Mid (20)
                </span>
                <span className="mt-0.5 block font-semibold text-[#29231D]">
                  {formatINR(insights.indicators.bollinger_middle)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
                  10-Bar Move
                </span>
                <span
                  className={`mt-0.5 block font-semibold ${
                    insights.price_change_pct >= 0 ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {insights.price_change_pct >= 0 ? '+' : ''}
                  {insights.price_change_pct.toFixed(2)}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Five Technical Indicators as Clean Research Notes */}
        <div className="p-5 sm:p-6 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
              Indicator Breakdown ({votes.length} Factors)
            </span>
            <span className="tabular-nums text-[11px] text-[#766B5B]">
              Agreement: <strong className="text-[#29231D]">{Math.max(bullishCount, bearishCount)}/{votes.length}</strong>
            </span>
          </div>

          <div className="divide-y divide-[#C9BEAC]/80 border-t border-b border-[#C9BEAC]">
            {votes.map((vote) => {
              const verdict = VERDICT_META[String(vote.verdict)] ?? VERDICT_META[0]
              return (
                <div
                  key={vote.name}
                  className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#29231D]">
                        {vote.name}
                      </span>
                      <span className="tabular-nums text-xs text-[#766B5B]">
                        {getIndicatorReading(vote.name, insights)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#766B5B]">{vote.label}</p>
                  </div>

                  <span
                    className={`w-fit shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.11em] ${verdict.border} ${verdict.color}`}
                  >
                    {verdict.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
