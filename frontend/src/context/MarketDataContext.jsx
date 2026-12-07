import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { fetchCandles, fetchInsights, fetchPnl, fetchTrades } from '../api'
import { useLastUpdated } from './LastUpdatedContext'

const DEFAULT_POLL_INTERVAL_MS = 5000
const MAX_PNL_HISTORY = 48

const MarketDataContext = createContext(null)

export function MarketDataProvider({ children }) {
  const { reportUpdate } = useLastUpdated()
  const [candles, setCandles] = useState([])
  const [trades, setTrades] = useState([])
  const [pnl, setPnl] = useState(null)
  const [insights, setInsights] = useState(null)
  const [pnlHistory, setPnlHistory] = useState([])
  const [ticker, setTicker] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pollIntervalMs, setPollIntervalMs] = useState(DEFAULT_POLL_INTERVAL_MS)

  const prevCloseRef = useRef(null)

  const pollAll = useCallback(
    async ({ initial = false } = {}) => {
      try {
        const [candleData, tradeData, pnlData, insightData] = await Promise.all([
          fetchCandles(),
          fetchTrades(),
          fetchPnl(),
          fetchInsights(),
        ])

        setCandles(candleData)
        setTrades(tradeData)
        setPnl(pnlData)
        setInsights(insightData)

        if (candleData.length > 0) {
          const latest = candleData[candleData.length - 1]
          const first = candleData[0]
          const prevClose = prevCloseRef.current
          const tickChangePct = prevClose ? ((latest.close - prevClose) / prevClose) * 100 : 0
          const sessionChangePct = first.open ? ((latest.close - first.open) / first.open) * 100 : 0

          setTicker({
            price: latest.close,
            isUp: prevClose === null ? latest.close >= latest.open : latest.close >= prevClose,
            changePct: tickChangePct,
            sessionChangePct,
            sessionIsUp: sessionChangePct >= 0,
          })
          prevCloseRef.current = latest.close
        }

        if (pnlData) {
          const now = new Date()
          const net = pnlData.realized + pnlData.unrealized
          setPnlHistory((prev) => {
            const next = [
              ...prev,
              {
                ts: now.getTime(),
                timeLabel: now.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: false,
                }),
                net,
                realized: pnlData.realized,
                unrealized: pnlData.unrealized,
                roi: pnlData.roi_percentage,
              },
            ]
            return next.slice(-MAX_PNL_HISTORY)
          })
        }

        setError(null)
        reportUpdate()
      } catch {
        setError('Unable to connect to market data feed. Ensure backend is running on port 8000.')
      } finally {
        if (initial) setIsLoading(false)
      }
    },
    [reportUpdate],
  )

  useEffect(() => {
    pollAll({ initial: true })
  }, [pollAll])

  useEffect(() => {
    if (!pollIntervalMs) return

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        pollAll({ initial: false })
      }
    }, pollIntervalMs)

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        pollAll({ initial: false })
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [pollAll, pollIntervalMs])

  return (
    <MarketDataContext.Provider
      value={{
        candles,
        trades,
        pnl,
        insights,
        pnlHistory,
        ticker,
        isLoading,
        error,
        pollIntervalMs,
        setPollIntervalMs,
        refreshNow: () => pollAll({ initial: false }),
      }}
    >
      {children}
    </MarketDataContext.Provider>
  )
}

export function useMarketData() {
  const ctx = useContext(MarketDataContext)
  if (!ctx) throw new Error('useMarketData must be used within a MarketDataProvider')
  return ctx
}
