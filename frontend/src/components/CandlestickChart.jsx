import { CandlestickSeries, ColorType, CrosshairMode, createChart, createSeriesMarkers } from 'lightweight-charts'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMarketData } from '../context/MarketDataContext'
import { formatCandleDateTime, formatINR } from '../utils/marketMath'
import { ErrorCard, SkeletonBlock } from './StatusCard'

const UP_COLOR = '#28794C'
const DOWN_COLOR = '#C94C43'
const BG_COLOR = '#F3EBDD'
const GRID_COLOR = '#E2D8C7'
const BORDER_COLOR = '#C9BEAC'
const TEXT_MUTED = '#766B5B'
const ACCENT_COLOR = '#A68A58'

const TIME_RANGES = [
  { id: '1H', label: '1H', bars: 3 },
  { id: '4H', label: '4H', bars: 8 },
  { id: '1D', label: '1D', bars: 13 },
  { id: '1W', label: '1W', bars: null },
  { id: '1M', label: '1M', bars: null },
]

function toMarkers(trades) {
  const merged = new Map()
  for (const trade of trades) {
    const key = `${trade.time}-${trade.type}`
    const existing = merged.get(key)
    if (existing) {
      existing.size += trade.size
    } else {
      merged.set(key, { ...trade })
    }
  }

  return [...merged.values()]
    .sort((a, b) => a.time - b.time)
    .map((trade) => ({
      time: trade.time,
      position: trade.type === 'buy' ? 'belowBar' : 'aboveBar',
      color: trade.type === 'buy' ? UP_COLOR : DOWN_COLOR,
      shape: trade.type === 'buy' ? 'arrowUp' : 'arrowDown',
      text: `${trade.size}`,
      size: 0.85,
    }))
}

export default function CandlestickChart({ compact = false }) {
  const { candles, trades, ticker, insights, isLoading, error, refreshNow } = useMarketData()

  const containerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)
  const markersApiRef = useRef(null)
  const hasInitializedSeriesRef = useRef(false)
  const candlesByTimeRef = useRef(new Map())
  const tradesByTimeRef = useRef(new Map())

  const [selectedRange, setSelectedRange] = useState('1W')
  const [hoveredBar, setHoveredBar] = useState(null)

  // Keep fast lookup maps for hover tooltip enrichment (volume + trade fills)
  useEffect(() => {
    const cMap = new Map()
    for (const c of candles) cMap.set(c.time, c)
    candlesByTimeRef.current = cMap
  }, [candles])

  useEffect(() => {
    const tMap = new Map()
    for (const t of trades) {
      const list = tMap.get(t.time) ?? []
      list.push(t)
      tMap.set(t.time, list)
    }
    tradesByTimeRef.current = tMap
  }, [trades])

  const applyTimeRange = useCallback((rangeId, totalBars) => {
    const chart = chartRef.current
    if (!chart || totalBars === 0) return
    const cfg = TIME_RANGES.find((r) => r.id === rangeId)
    if (!cfg || !cfg.bars || cfg.bars >= totalBars) {
      chart.timeScale().fitContent()
      return
    }
    chart.timeScale().setVisibleLogicalRange({
      from: Math.max(0, totalBars - cfg.bars) - 0.4,
      to: totalBars - 0.3,
    })
  }, [])

  // Initialize lightweight-charts instance once
  useEffect(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: BG_COLOR },
        textColor: TEXT_MUTED,
        fontFamily: "'DM Sans', 'Inter', sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: GRID_COLOR, style: 1 },
        horzLines: { color: GRID_COLOR, style: 1 },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: ACCENT_COLOR,
          width: 1,
          style: 2,
          labelBackgroundColor: '#29231D',
        },
        horzLine: {
          color: ACCENT_COLOR,
          width: 1,
          style: 2,
          labelBackgroundColor: '#29231D',
        },
      },
      rightPriceScale: {
        borderColor: BORDER_COLOR,
        scaleMargins: { top: 0.14, bottom: 0.14 },
      },
      timeScale: {
        borderColor: BORDER_COLOR,
        timeVisible: true,
        secondsVisible: false,
      },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: UP_COLOR,
      downColor: DOWN_COLOR,
      borderUpColor: UP_COLOR,
      borderDownColor: DOWN_COLOR,
      wickUpColor: UP_COLOR,
      wickDownColor: DOWN_COLOR,
    })

    chartRef.current = chart
    seriesRef.current = series
    markersApiRef.current = createSeriesMarkers(series, [])
    hasInitializedSeriesRef.current = false

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.point || param.point.x < 0 || param.point.y < 0) {
        setHoveredBar(null)
        return
      }
      const ohlc = param.seriesData.get(series)
      if (!ohlc) {
        setHoveredBar(null)
        return
      }
      const fullCandle = candlesByTimeRef.current.get(param.time)
      const barTrades = tradesByTimeRef.current.get(param.time) ?? []
      setHoveredBar({
        time: param.time,
        open: ohlc.open,
        high: ohlc.high,
        low: ohlc.low,
        close: ohlc.close,
        volume: fullCandle?.volume ?? null,
        trades: barTrades,
      })
    })

    const observer = new ResizeObserver((entries) => {
      if (!entries[0]) return
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) {
        chart.applyOptions({ width: Math.floor(width), height: Math.floor(height) })
      }
    })
    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      markersApiRef.current = null
      hasInitializedSeriesRef.current = false
    }
  }, [])

  // Sync candles & markers into the chart on each poll
  useEffect(() => {
    const series = seriesRef.current
    const markersApi = markersApiRef.current
    if (!series || !markersApi || candles.length === 0) return

    if (!hasInitializedSeriesRef.current) {
      series.setData(
        candles.map((c) => ({
          time: c.time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        })),
      )
      hasInitializedSeriesRef.current = true
      applyTimeRange(selectedRange, candles.length)
    } else {
      const last = candles[candles.length - 1]
      series.update({
        time: last.time,
        open: last.open,
        high: last.high,
        low: last.low,
        close: last.close,
      })
    }

    markersApi.setMarkers(toMarkers(trades))
  }, [candles, trades, selectedRange, applyTimeRange])

  const handleSelectRange = (rangeId) => {
    setSelectedRange(rangeId)
    applyTimeRange(rangeId, candles.length)
  }

  const latestCandle = candles.length > 0 ? candles[candles.length - 1] : null
  const displayBar = hoveredBar ?? (latestCandle ? { ...latestCandle, trades: [] } : null)

  const signalBadgeStyle = useMemo(() => {
    const sig = insights?.signal
    if (sig === 'BUY') return 'border-[#28794C]/40 bg-[#28794C]/10 text-[#28794C]'
    if (sig === 'SELL') return 'border-[#C94C43]/40 bg-[#C94C43]/10 text-[#C94C43]'
    return 'border-[#A68A58]/50 bg-[#A68A58]/12 text-[#766B5B]'
  }, [insights?.signal])

  return (
    <section
      aria-label="Price chart"
      className="flex flex-col rounded-md border border-[#C9BEAC] bg-[#F3EBDD]"
    >
      {/* Top Editorial Bar: Asset, Live Price, Timeframe Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C9BEAC] px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
              Market Pulse Index · 30m Intraday
            </span>
            {insights && (
              <span
                title={insights.signal_reason}
                className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${signalBadgeStyle}`}
              >
                Signal: {insights.signal}
              </span>
            )}
          </div>

          <div
            key={ticker?.price}
            className="flash-on-update flex flex-wrap items-baseline gap-3 rounded"
          >
            {ticker ? (
              <>
                <span className="font-editorial tabular-nums text-3xl tracking-tight text-[#29231D] sm:text-4xl">
                  {formatINR(ticker.price)}
                </span>
                <span
                  className={`tabular-nums text-sm font-semibold ${
                    ticker.isUp ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {ticker.isUp ? '▲' : '▼'} {Math.abs(ticker.changePct).toFixed(3)}%{' '}
                  <span className="text-xs font-normal text-[#766B5B]">tick</span>
                </span>
                <span
                  className={`tabular-nums text-xs font-medium ${
                    ticker.sessionIsUp ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  ({ticker.sessionIsUp ? '+' : ''}
                  {ticker.sessionChangePct.toFixed(2)}% period)
                </span>
              </>
            ) : (
              <SkeletonBlock className="h-9 w-48" />
            )}
          </div>
        </div>

        {/* Time-range selector (horizontal on all viewports) */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Chart time range"
            className="flex items-center rounded border border-[#C9BEAC] bg-[#E9E0D0]/65 p-0.5"
          >
            {TIME_RANGES.map((range) => {
              const active = selectedRange === range.id
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => handleSelectRange(range.id)}
                  className={`rounded-[4px] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                    active
                      ? 'bg-[#29231D] text-[#F3EBDD]'
                      : 'text-[#766B5B] hover:text-[#29231D]'
                  }`}
                >
                  {range.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Sub-bar: Hover OHLCV Tooltip Readout + Chart Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9BEAC]/70 bg-[#E9E0D0]/40 px-5 py-2 text-xs sm:px-6">
        <div className="tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1 text-[#766B5B]">
          {displayBar ? (
            <>
              <span className="font-medium text-[#29231D]">
                {hoveredBar ? formatCandleDateTime(displayBar.time) : 'Latest Bar'}
              </span>
              <span>
                O <strong className="font-semibold text-[#29231D]">{displayBar.open.toFixed(2)}</strong>
              </span>
              <span>
                H <strong className="font-semibold text-[#29231D]">{displayBar.high.toFixed(2)}</strong>
              </span>
              <span>
                L <strong className="font-semibold text-[#29231D]">{displayBar.low.toFixed(2)}</strong>
              </span>
              <span>
                C{' '}
                <strong
                  className={`font-semibold ${
                    displayBar.close >= displayBar.open ? 'text-[#28794C]' : 'text-[#C94C43]'
                  }`}
                >
                  {displayBar.close.toFixed(2)}
                </strong>
              </span>
              {displayBar.volume !== null && displayBar.volume !== undefined && (
                <span>
                  Vol{' '}
                  <strong className="font-semibold text-[#29231D]">
                    {displayBar.volume.toLocaleString('en-IN')}
                  </strong>
                </span>
              )}
              {displayBar.trades?.length > 0 && (
                <span className="flex items-center gap-1.5">
                  {displayBar.trades.map((t, idx) => (
                    <span
                      key={`${t.time}-${t.type}-${idx}`}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        t.type === 'buy'
                          ? 'border-[#28794C]/40 bg-[#28794C]/10 text-[#28794C]'
                          : 'border-[#C94C43]/40 bg-[#C94C43]/10 text-[#C94C43]'
                      }`}
                    >
                      {t.type} {t.size} @ ₹{t.price.toFixed(2)}
                    </span>
                  ))}
                </span>
              )}
            </>
          ) : (
            <span>Hover over any candle to inspect OHLCV &amp; executions</span>
          )}
        </div>

        {/* Chart Legends */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#766B5B]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-1.5 rounded-[2px] bg-[#28794C]" />
            Bullish
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-1.5 rounded-[2px] bg-[#C94C43]" />
            Bearish
          </span>
          <span className="flex items-center gap-1 text-[#28794C]">
            <span>▲</span>
            <span className="text-[#766B5B]">Buy Fill</span>
          </span>
          <span className="flex items-center gap-1 text-[#C94C43]">
            <span>▼</span>
            <span className="text-[#766B5B]">Sell Fill</span>
          </span>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div className={`relative w-full p-2 sm:p-3 ${compact ? 'h-[320px] sm:h-[380px]' : 'h-[360px] sm:h-[440px] lg:h-[500px]'}`}>
        {isLoading && candles.length === 0 && !error && (
          <div className="absolute inset-3 z-10 flex flex-col gap-3 bg-[#F3EBDD]">
            <SkeletonBlock className="h-full w-full" />
          </div>
        )}
        {error && candles.length === 0 && (
          <div className="absolute inset-3 z-10">
            <ErrorCard message={error} onRetry={refreshNow} />
          </div>
        )}
        <div ref={containerRef} className="h-full w-full" />
      </div>
    </section>
  )
}
