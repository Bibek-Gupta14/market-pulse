export function ErrorCard({ message, onRetry }) {
  return (
    <div className="flex h-full min-h-[120px] w-full flex-col items-center justify-center gap-3 rounded-md border border-[#C94C43]/50 bg-[#E9E0D0] p-5 text-center">
      <p className="text-sm font-medium text-[#C94C43]">
        {message ?? 'Unable to connect to market data feed.'}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded border border-[#C9BEAC] bg-[#F3EBDD] px-3 py-1.5 text-xs font-medium uppercase tracking-[0.1em] text-[#29231D] transition-colors hover:border-[#A68A58] hover:bg-[#E9E0D0]"
        >
          Retry Connection
        </button>
      )}
    </div>
  )
}

export function SkeletonBlock({ className = '' }) {
  return <div className={`animate-pulse rounded-md bg-[#E9E0D0] ${className}`} />
}
