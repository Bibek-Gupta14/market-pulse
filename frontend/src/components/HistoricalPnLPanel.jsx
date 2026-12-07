import { useMarketData } from '../context/MarketDataContext'
import { formatINR } from '../utils/marketMath'

function PnlSparkline({ history }) {
  if (!history || history.length < 2) {
    return (
      <div className="flex h-28 items-center justify-center rounded border border-[#C9BEAC] bg-[#E9E0D0]/40 px-4 text-xs text-[#766B5B]">
        Collecting live 5-second P&amp;L observations… ({history.length} snapshot recorded)
      </div>
    )
  }

  const width = 640
  const height = 112
  const padX = 12
  const padY = 14
  const values = history.map((h) => h.net)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1

  const points = values.map((v, i) => {
    const x = padX + (i / (values.length - 1)) * (width - padX * 2)
    const y = padY + (1 - (v - min) / span) * (height - padY * 2)
    return { x, y }
  })

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const latestNet = values[values.length - 1]
  const strokeColor = latestNet >= 0 ? '#28794C' : '#C94C43'

  return (
    <div className="rounded border border-[#C9BEAC] bg-[#E9E0D0]/35 p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-[#766B5B]">
        <span className="uppercase tracking-[0.12em]">
          Observed Session Net P&amp;L Curve ({history.length} ticks)
        </span>
        <span className="tabular-nums">
          Low {formatINR(min)} · High {formatINR(max)}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full overflow-visible">
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="3.5"
          fill={strokeColor}
        />
      </svg>
    </div>
  )
}

export default function HistoricalPnLPanel() {
  const { pnlHistory } = useMarketData()
  const recentSnapshots = [...pnlHistory].reverse().slice(0, 8)

  return (
    <div className="flex flex-col gap-4">
      <PnlSparkline history={pnlHistory} />

      <div className="overflow-x-auto rounded border border-[#C9BEAC]">
        <table className="w-full min-w-[480px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#C9BEAC] bg-[#E9E0D0]/65 text-[10px] uppercase tracking-[0.13em] text-[#766B5B]">
              <th className="px-4 py-2.5 font-medium">Observed At</th>
              <th className="px-4 py-2.5 text-right font-medium">Net P&amp;L</th>
              <th className="px-4 py-2.5 text-right font-medium">Realised</th>
              <th className="px-4 py-2.5 text-right font-medium">Unrealised</th>
              <th className="px-4 py-2.5 text-right font-medium">ROI</th>
            </tr>
          </thead>
          <tbody className="tabular-nums divide-y divide-[#C9BEAC]/70">
            {recentSnapshots.map((row) => (
              <tr key={row.ts} className="hover:bg-[#E9E0D0]/40">
                <td className="px-4 py-2 text-[#766B5B]">{row.timeLabel} IST</td>
                <td
                  className={`px-4 py-2 text-right font-semibold ${
                    row.net >= 0 ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {formatINR(row.net, { signed: true })}
                </td>
                <td
                  className={`px-4 py-2 text-right ${
                    row.realized >= 0 ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {formatINR(row.realized, { signed: true })}
                </td>
                <td
                  className={`px-4 py-2 text-right ${
                    row.unrealized >= 0 ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {formatINR(row.unrealized, { signed: true })}
                </td>
                <td
                  className={`px-4 py-2 text-right font-medium ${
                    row.roi >= 0 ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {row.roi >= 0 ? '+' : ''}
                  {row.roi.toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
