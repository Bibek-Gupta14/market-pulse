import { useState } from 'react'
import AIInsights from './components/AIInsights'
import AnalyticsRiskPanel from './components/AnalyticsRiskPanel'
import CandlestickChart from './components/CandlestickChart'
import CollapsibleSection from './components/CollapsibleSection'
import Header from './components/Header'
import HistoricalPnLPanel from './components/HistoricalPnLPanel'
import PortfolioSummary from './components/PortfolioSummary'
import TradeHistoryPanel from './components/TradeHistoryPanel'
import { LastUpdatedProvider } from './context/LastUpdatedContext'
import { MarketDataProvider, useMarketData } from './context/MarketDataContext'

function DashboardShell() {
  const [activeTab, setActiveTab] = useState('overview')
  const { trades, pnlHistory } = useMarketData()

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F3EBDD] text-[#29231D]">
      <Header activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="mx-auto flex max-w-[1360px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'overview' && (
          <>
            <PortfolioSummary />

            <CandlestickChart />

            <AIInsights />

            <div className="flex flex-col gap-4 pt-1">
              <div className="flex items-center justify-between border-b border-[#C9BEAC] pb-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
                  Supporting Ledgers &amp; Analytics
                </span>
                <span className="text-[11px] text-[#766B5B]">Expandable Research Panels</span>
              </div>

              <CollapsibleSection
                eyebrow="Order Ledger"
                title="Trade History"
                summaryText={`${trades.length} recorded fills`}
                defaultOpen={false}
              >
                <TradeHistoryPanel />
              </CollapsibleSection>

              <CollapsibleSection
                eyebrow="Quantitative Profile"
                title="Market Analytics & Risk Metrics"
                summaryText="Volatility, drawdown, volume Z-score & key levels"
                defaultOpen={false}
              >
                <AnalyticsRiskPanel />
              </CollapsibleSection>

              <CollapsibleSection
                eyebrow="Session Progression"
                title="Historical P&L Trajectory"
                summaryText={`${pnlHistory.length} live session snapshots`}
                defaultOpen={false}
              >
                <HistoricalPnLPanel />
              </CollapsibleSection>
            </div>
          </>
        )}

        {activeTab === 'analytics' && (
          <>
            <div className="border-b border-[#C9BEAC] pb-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
                Quantitative Desk
              </p>
              <h1 className="font-editorial mt-1 text-3xl text-[#29231D]">
                Market Analytics &amp; Portfolio Risk
              </h1>
            </div>

            <PortfolioSummary />

            <section className="rounded-md border border-[#C9BEAC] bg-[#F3EBDD] p-5 sm:p-6">
              <AnalyticsRiskPanel />
            </section>

            <section className="rounded-md border border-[#C9BEAC] bg-[#F3EBDD] p-5 sm:p-6">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.13em] text-[#766B5B]">
                Historical P&amp;L Progression
              </p>
              <HistoricalPnLPanel />
            </section>
          </>
        )}

        {activeTab === 'trades' && (
          <>
            <div className="border-b border-[#C9BEAC] pb-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
                Execution Blotter
              </p>
              <h1 className="font-editorial mt-1 text-3xl text-[#29231D]">
                Trade History &amp; Mark-to-Market
              </h1>
            </div>

            <PortfolioSummary />

            <section className="rounded-md border border-[#C9BEAC] bg-[#F3EBDD] p-5 sm:p-6">
              <TradeHistoryPanel />
            </section>
          </>
        )}

        {activeTab === 'insights' && (
          <>
            <div className="border-b border-[#C9BEAC] pb-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
                Systematic Signal Memo
              </p>
              <h1 className="font-editorial mt-1 text-3xl text-[#29231D]">
                AI Insights &amp; Technical Confluence
              </h1>
            </div>

            <AIInsights detailed />

            <CandlestickChart compact />
          </>
        )}
      </main>

      <footer className="mt-6 border-t border-[#C9BEAC] bg-[#E9E0D0]/45">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 px-4 py-4 text-[11px] text-[#766B5B] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>Market Pulse · Editorial Financial Intelligence</span>
          <span>
            Rule-based technical synthesis on simulated intraday data · For analytical demonstration only
          </span>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <LastUpdatedProvider>
      <MarketDataProvider>
        <DashboardShell />
      </MarketDataProvider>
    </LastUpdatedProvider>
  )
}
