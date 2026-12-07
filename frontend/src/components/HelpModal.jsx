import { useEffect } from 'react'
import { createPortal } from 'react-dom'

const SECTIONS = [
  {
    title: 'Portfolio Performance',
    items: [
      'Net P&L Today combines realised (locked-in) and unrealised (open-position) profit or loss against ₹1,00,000 deployed capital.',
      'ROI percentage measures total net return relative to deployed capital and updates live on each 5-second market poll.',
    ],
  },
  {
    title: 'Price Chart & Execution Markers',
    items: [
      'Each candlestick represents 30 minutes of market activity. Forest green indicates a higher close than open; terracotta crimson indicates a lower close.',
      'Arrows plotted on candles mark trade executions: upward green arrows denote Buy orders, downward crimson arrows denote Sell orders, labelled with share quantity.',
      'Use the 1H, 4H, 1D, 1W, and 1M range selectors to inspect recent price action or zoom out to the full multi-session view.',
    ],
  },
  {
    title: 'AI Insights & Trade Signal',
    items: [
      'A transparent, rule-based engine synthesises five classic technical indicators: RSI (14), MACD (12/26/9), 20-period SMA Trend, Bollinger Bands (20, 2σ), and 10-bar Momentum.',
      'BUY or SELL requires a net majority of at least ±2 indicator votes; split signals resolve to HOLD.',
      'Confidence % reflects how strongly the five indicators align. Any statistical volume anomaly (|Z-score| > 2) automatically overrides the call to HOLD.',
    ],
  },
  {
    title: 'Analytics, Risk & Ledger',
    items: [
      'Market Analytics and Risk Metrics compute bar volatility (σ), maximum closing drawdown, session range, and candle breadth directly from the live OHLCV feed.',
      'Historical P&L logs observed live snapshots during your active session, while Trade History details recent order fills and mark-to-market comparisons.',
    ],
  },
]

export default function HelpModal({ onClose }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  return createPortal(
    <div
      className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#29231D]/45 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal-pop-in my-auto w-full max-w-2xl rounded-md border border-[#C9BEAC] bg-[#F3EBDD] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="How to read this dashboard"
      >
        <div className="flex items-start justify-between border-b border-[#C9BEAC] pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#766B5B]">
              Methodology &amp; Guide
            </p>
            <h2 className="font-editorial mt-1 text-2xl text-[#29231D]">
              Reading Market Pulse
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#C9BEAC] bg-[#E9E0D0]/60 text-sm text-[#766B5B] transition-colors hover:border-[#A68A58] hover:text-[#29231D]"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {SECTIONS.map((section) => (
            <div key={section.title} className="border-t border-[#C9BEAC]/70 pt-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[#A68A58]">
                {section.title}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {section.items.map((item) => (
                  <li key={item} className="text-xs leading-relaxed text-[#29231D]/90">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
