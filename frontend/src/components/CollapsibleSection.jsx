import { useState } from 'react'

export default function CollapsibleSection({
  title,
  eyebrow,
  summaryText,
  defaultOpen = false,
  children,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <section className="rounded-md border border-[#C9BEAC] bg-[#F3EBDD]">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#E9E0D0]/50 sm:px-6"
      >
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#766B5B]">
              {eyebrow}
            </p>
          )}
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="font-editorial text-xl text-[#29231D]">{title}</h3>
            {summaryText && (
              <span className="tabular-nums text-xs text-[#766B5B]">{summaryText}</span>
            )}
          </div>
        </div>

        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#C9BEAC] bg-[#E9E0D0]/60 text-xs font-medium text-[#29231D]">
          {isOpen ? '−' : '+'}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[#C9BEAC] p-5 sm:p-6">
          {children}
        </div>
      )}
    </section>
  )
}
