import { useEffect, useState } from 'react'
import { useLastUpdated } from '../context/LastUpdatedContext'
import { useMarketData } from '../context/MarketDataContext'
import HelpModal from './HelpModal'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'trades', label: 'Trade History' },
  { id: 'insights', label: 'AI Insights' },
]

function useTick() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

export default function Header({ activeTab, onSelectTab }) {
  const now = useClock()
  const time = now.toLocaleTimeString('en-IN', { hour12: false })
  const dateLabel = now.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const { lastUpdated } = useLastUpdated()
  const { error, pollIntervalMs, setPollIntervalMs, refreshNow } = useMarketData()
  useTick()

  const secondsAgo = lastUpdated ? Math.max(0, Math.round((now.getTime() - lastUpdated) / 1000)) : null
  const updatedLabel = secondsAgo === null ? 'syncing…' : secondsAgo < 1 ? 'just now' : `${secondsAgo}s ago`
  const isLive = !error

  return (
    <header className="sticky top-0 z-30 border-b border-[#C9BEAC] bg-[#F3EBDD]">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Editorial Branding + Market Status */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#C9BEAC] bg-[#E9E0D0] transition-colors group-hover:border-[#A68A58]">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-[#29231D]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path d="M3 16.5l5-5 4 3.5 8.5-8.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 6.5h4.5V11" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div className="flex flex-col">
              <span className="font-editorial text-xl leading-none tracking-tight text-[#29231D]">
                Market Pulse
              </span>
              <span className="mt-0.5 hidden text-[10px] uppercase tracking-[0.16em] text-[#766B5B] sm:block">
                Financial Intelligence
              </span>
            </div>
          </button>

          <span className="hidden h-5 w-px bg-[#C9BEAC] md:block" aria-hidden="true" />

          {/* Live Status Indicator */}
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] ${
                error
                  ? 'border-[#C94C43]/30 bg-[#C94C43]/8 text-[#C94C43]'
                  : pollIntervalMs === 0
                    ? 'border-[#A68A58]/40 bg-[#A68A58]/10 text-[#766B5B]'
                    : 'border-[#28794C]/30 bg-[#28794C]/8 text-[#28794C]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  error
                    ? 'bg-[#C94C43]'
                    : pollIntervalMs === 0
                      ? 'bg-[#A68A58]'
                      : 'animate-pulse bg-[#28794C]'
                }`}
              />
              {error ? 'Offline' : pollIntervalMs === 0 ? 'Paused' : 'Live'}
            </span>
            <select
              aria-label="Feed refresh interval"
              value={pollIntervalMs}
              onChange={(e) => setPollIntervalMs(Number(e.target.value))}
              className="rounded border border-[#C9BEAC] bg-[#E9E0D0]/60 px-1.5 py-0.5 text-[11px] font-medium text-[#29231D] focus:border-[#A68A58] focus:outline-none"
            >
              <option value={2000}>2s</option>
              <option value={5000}>5s</option>
              <option value={15000}>15s</option>
              <option value={30000}>30s</option>
              <option value={0}>Paused</option>
            </select>
            <span className="hidden text-xs text-[#766B5B] xl:inline">Updated {updatedLabel}</span>
          </div>
        </div>

        {/* Center: Primary Navigation (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative rounded px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.11em] transition-colors ${
                  isActive
                    ? 'bg-[#E9E0D0] text-[#29231D]'
                    : 'text-[#766B5B] hover:bg-[#E9E0D0]/60 hover:text-[#29231D]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute right-3.5 bottom-0 left-3.5 h-[2px] bg-[#A68A58]" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Right: Clock, Help, User Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <div className="hidden flex-col items-end sm:flex">
            <span className="tabular-nums text-xs font-medium tracking-wider text-[#29231D]">
              {time} IST
            </span>
            <span className="text-[10px] uppercase tracking-[0.12em] text-[#766B5B]">
              {dateLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={refreshNow}
            title="Refresh market feed now"
            aria-label="Refresh market feed"
            className="hidden h-8 w-8 items-center justify-center rounded border border-[#C9BEAC] bg-[#F3EBDD] text-[#766B5B] transition-colors hover:border-[#A68A58] hover:text-[#29231D] sm:flex"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path
                d="M21 12a9 9 0 1 1-2.64-6.36"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            aria-label="How to read this dashboard"
            title="How to read this dashboard"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#C9BEAC] bg-[#F3EBDD] text-xs font-semibold text-[#766B5B] transition-colors hover:border-[#A68A58] hover:text-[#29231D]"
          >
            ?
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsProfileOpen((v) => !v)}
              aria-expanded={isProfileOpen}
              className="flex items-center gap-2 rounded border border-[#C9BEAC] bg-[#E9E0D0]/70 px-2 py-1 text-left transition-colors hover:border-[#A68A58]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-[#29231D] text-[11px] font-semibold tracking-wide text-[#F3EBDD]">
                BG
              </span>
              <span className="hidden text-xs font-medium text-[#29231D] md:inline">
                Bibek Gupta
              </span>
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-md border border-[#C9BEAC] bg-[#F3EBDD] p-3">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#766B5B]">
                  Account Desk
                </p>
                <p className="mt-1 text-sm font-semibold text-[#29231D]">Bibek Gupta</p>
                <p className="text-xs text-[#766B5B]">Intraday Equity Desk · INR</p>
                <div className="mt-2.5 border-t border-[#C9BEAC] pt-2 text-[11px] text-[#766B5B]">
                  Feed cadence: every 5s · Updated {updatedLabel}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Mobile / Tablet Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 border-t border-[#C9BEAC]/70 bg-[#E9E0D0]/50 px-3 py-1.5 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIsProfileOpen(false)
                onSelectTab(item.id)
              }}
              className={`flex-1 whitespace-nowrap rounded px-1.5 py-1.5 text-center text-[10px] font-medium uppercase tracking-[0.04em] transition-colors sm:px-2 sm:text-[11px] sm:tracking-[0.08em] ${
                isActive
                  ? 'border border-[#C9BEAC] bg-[#F3EBDD] text-[#29231D]'
                  : 'text-[#766B5B] hover:text-[#29231D]'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>

      {isHelpOpen && <HelpModal onClose={() => setIsHelpOpen(false)} />}
    </header>
  )
}
