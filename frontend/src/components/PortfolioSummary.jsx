import { useMarketData } from '../context/MarketDataContext'
import { CAPITAL_DEPLOYED, formatINR } from '../utils/marketMath'
import { ErrorCard, SkeletonBlock } from './StatusCard'

export default function PortfolioSummary() {
  const { pnl, error, refreshNow } = useMarketData()

  if (error && !pnl) {
    return (
      <section aria-label="Portfolio summary">
        <ErrorCard message={error} onRetry={refreshNow} />
      </section>
    )
  }

  if (!pnl) {
    return (
      <section
        aria-label="Portfolio summary loading"
        className="rounded-md border border-[#C9BEAC] bg-[#E9E0D0]/55 p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <SkeletonBlock className="h-14 lg:col-span-2" />
          <SkeletonBlock className="h-14" />
          <SkeletonBlock className="h-14" />
          <SkeletonBlock className="h-14" />
        </div>
      </section>
    )
  }

  const netPnl = pnl.realized + pnl.unrealized
  const netPositive = netPnl >= 0
  const roiPositive = pnl.roi_percentage >= 0
  const realizedPositive = pnl.realized >= 0
  const unrealizedPositive = pnl.unrealized >= 0

  return (
    <section
      aria-label="Portfolio performance summary"
      className="rounded-md border border-[#C9BEAC] bg-[#E9E0D0]/50"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Hero: Net P&L Today */}
        <div
          key={netPnl}
          className="flash-on-update flex flex-col justify-between border-b border-[#C9BEAC] px-5 py-4 sm:px-6 lg:col-span-4 lg:border-r lg:border-b-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
              Net P&amp;L Today
            </span>
            <span
              className={`tabular-nums rounded border px-2 py-0.5 text-[11px] font-semibold ${
                roiPositive
                  ? 'border-[#28794C]/35 bg-[#28794C]/8 text-[#28794C]'
                  : 'border-[#C94C43]/35 bg-[#C94C43]/8 text-[#C94C43]'
              }`}
            >
              {roiPositive ? '+' : ''}
              {pnl.roi_percentage.toFixed(2)}% ROI
            </span>
          </div>

          <div
            className={`font-editorial tabular-nums mt-2 flex items-baseline gap-2 text-3xl tracking-tight sm:text-[34px] ${
              netPositive ? 'text-[#28794C]' : 'text-[#C94C43]'
            }`}
          >
            <span className="font-sans text-base font-semibold">
              {netPositive ? '▲' : '▼'}
            </span>
            <span>{formatINR(netPnl, { signed: true })}</span>
          </div>
        </div>

        {/* Secondary Metrics with thin 1px dividers */}
        <div className="grid grid-cols-2 lg:col-span-8 lg:grid-cols-4">
          <div className="flex flex-col justify-between border-r border-b border-[#C9BEAC] px-4 py-4 sm:px-5 lg:border-b-0">
            <span className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
              ROI Percentage
            </span>
            <span
              className={`tabular-nums mt-2 text-lg font-semibold ${
                roiPositive ? 'text-[#28794C]' : 'text-[#C94C43]'
              }`}
            >
              {roiPositive ? '+' : ''}
              {pnl.roi_percentage.toFixed(2)}%
            </span>
            <span className="mt-1 text-[11px] text-[#766B5B]">Intraday return</span>
          </div>

          <div className="flex flex-col justify-between border-b border-[#C9BEAC] px-4 py-4 sm:px-5 lg:border-r lg:border-b-0">
            <span className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
              Deployed Capital
            </span>
            <span className="tabular-nums mt-2 text-lg font-semibold text-[#29231D]">
              {formatINR(CAPITAL_DEPLOYED, { decimals: 0 })}
            </span>
            <span className="mt-1 text-[11px] text-[#766B5B]">Allocated margin</span>
          </div>

          <div
            key={`r-${pnl.realized}`}
            className="flash-on-update flex flex-col justify-between border-r border-[#C9BEAC] px-4 py-4 sm:px-5"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
              Realised P&amp;L
            </span>
            <span
              className={`tabular-nums mt-2 text-lg font-semibold ${
                realizedPositive ? 'text-[#28794C]' : 'text-[#C94C43]'
              }`}
            >
              {formatINR(pnl.realized, { signed: true })}
            </span>
            <span className="mt-1 text-[11px] text-[#766B5B]">Locked-in fills</span>
          </div>

          <div
            key={`u-${pnl.unrealized}`}
            className="flash-on-update flex flex-col justify-between px-4 py-4 sm:px-5"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
              Unrealised P&amp;L
            </span>
            <span
              className={`tabular-nums mt-2 text-lg font-semibold ${
                unrealizedPositive ? 'text-[#28794C]' : 'text-[#C94C43]'
              }`}
            >
              {formatINR(pnl.unrealized, { signed: true })}
            </span>
            <span className="mt-1 text-[11px] text-[#766B5B]">Open exposure</span>
          </div>
        </div>
      </div>
    </section>
  )
}
