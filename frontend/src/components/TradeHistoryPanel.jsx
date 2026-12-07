import { useMarketData } from '../context/MarketDataContext'
import { formatCandleDateTime, formatINR } from '../utils/marketMath'
import { ErrorCard, SkeletonBlock } from './StatusCard'

export default function TradeHistoryPanel() {
  const { trades, ticker, error, isLoading, refreshNow } = useMarketData()

  if (error && trades.length === 0) {
    return <ErrorCard message={error} onRetry={refreshNow} />
  }

  if (isLoading && trades.length === 0) {
    return <SkeletonBlock className="h-44 w-full" />
  }

  const sortedTrades = [...trades].sort((a, b) => b.time - a.time)
  const buyCount = trades.filter((t) => t.type === 'buy').length
  const sellCount = trades.filter((t) => t.type === 'sell').length
  const totalVolume = trades.reduce((acc, t) => acc + t.size, 0)
  const totalNotional = trades.reduce((acc, t) => acc + t.size * t.price, 0)
  const livePrice = ticker?.price ?? null

  return (
    <div className="flex flex-col gap-4">
      {/* Compact Execution Summary */}
      <div className="tabular-nums grid grid-cols-2 rounded border border-[#C9BEAC] bg-[#E9E0D0]/45 sm:grid-cols-4">
        <div className="border-r border-b border-[#C9BEAC] px-4 py-3 sm:border-b-0">
          <span className="block text-[10px] uppercase tracking-[0.13em] text-[#766B5B]">
            Executions
          </span>
          <span className="mt-1 block text-base font-semibold text-[#29231D]">{trades.length}</span>
        </div>
        <div className="border-b border-[#C9BEAC] px-4 py-3 sm:border-r sm:border-b-0">
          <span className="block text-[10px] uppercase tracking-[0.13em] text-[#766B5B]">
            Buy / Sell Split
          </span>
          <span className="mt-1 block text-base font-semibold text-[#29231D]">
            <span className="text-[#28794C]">{buyCount}B</span> /{' '}
            <span className="text-[#C94C43]">{sellCount}S</span>
          </span>
        </div>
        <div className="border-r border-[#C9BEAC] px-4 py-3">
          <span className="block text-[10px] uppercase tracking-[0.13em] text-[#766B5B]">
            Shares Traded
          </span>
          <span className="mt-1 block text-base font-semibold text-[#29231D]">
            {totalVolume.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="block text-[10px] uppercase tracking-[0.13em] text-[#766B5B]">
            Gross Notional
          </span>
          <span className="mt-1 block text-base font-semibold text-[#29231D]">
            {formatINR(totalNotional, { decimals: 0 })}
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-x-auto rounded border border-[#C9BEAC]">
        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#C9BEAC] bg-[#E9E0D0]/65 text-[10px] uppercase tracking-[0.13em] text-[#766B5B]">
              <th className="px-4 py-2.5 font-medium">Bar Time</th>
              <th className="px-4 py-2.5 font-medium">Side</th>
              <th className="px-4 py-2.5 text-right font-medium">Qty</th>
              <th className="px-4 py-2.5 text-right font-medium">Fill Price</th>
              <th className="px-4 py-2.5 text-right font-medium">Notional</th>
              <th className="px-4 py-2.5 text-right font-medium">Vs. Live</th>
            </tr>
          </thead>
          <tbody className="tabular-nums divide-y divide-[#C9BEAC]/70">
            {sortedTrades.map((trade, idx) => {
              const isBuy = trade.type === 'buy'
              const notional = trade.price * trade.size
              const edgePerShare =
                livePrice !== null
                  ? isBuy
                    ? livePrice - trade.price
                    : trade.price - livePrice
                  : null
              const edgeTotal = edgePerShare !== null ? edgePerShare * trade.size : null

              return (
                <tr
                  key={`${trade.time}-${trade.type}-${trade.price}-${idx}`}
                  className="transition-colors hover:bg-[#E9E0D0]/45"
                >
                  <td className="px-4 py-2.5 text-[#766B5B]">
                    {formatCandleDateTime(trade.time)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                        isBuy
                          ? 'border-[#28794C]/35 bg-[#28794C]/8 text-[#28794C]'
                          : 'border-[#C94C43]/35 bg-[#C94C43]/8 text-[#C94C43]'
                      }`}
                    >
                      {trade.type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-[#29231D]">
                    {trade.size}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-[#29231D]">
                    {formatINR(trade.price)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#766B5B]">
                    {formatINR(notional)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-semibold ${
                      edgeTotal === null
                        ? 'text-[#766B5B]'
                        : edgeTotal >= 0
                          ? 'text-[#28794C]'
                          : 'text-[#C94C43]'
                    }`}
                  >
                    {edgeTotal === null ? '—' : formatINR(edgeTotal, { signed: true })}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
