import { createContext, useCallback, useContext, useRef, useState } from 'react'

const LastUpdatedContext = createContext(null)

export function LastUpdatedProvider({ children }) {
  const [lastUpdated, setLastUpdated] = useState(null)
  const latestRef = useRef(null)

  // Three panels (P&L, chart, insights) poll independently every 5s. Rather
  // than each showing its own "Updated Xs ago" text, they all report into
  // this single shared timestamp, shown once in the header.
  const reportUpdate = useCallback(() => {
    const now = Date.now()
    latestRef.current = now
    setLastUpdated(now)
  }, [])

  return (
    <LastUpdatedContext.Provider value={{ lastUpdated, reportUpdate }}>{children}</LastUpdatedContext.Provider>
  )
}

export function useLastUpdated() {
  const ctx = useContext(LastUpdatedContext)
  if (!ctx) throw new Error('useLastUpdated must be used within a LastUpdatedProvider')
  return ctx
}
