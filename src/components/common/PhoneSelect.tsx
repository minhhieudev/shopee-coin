import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Smartphone } from 'lucide-react'

export interface PhoneSelectOption {
  name: string
  count?: number
}

interface PhoneSelectProps {
  value: string
  onChange: (next: string) => void
  options: PhoneSelectOption[]
  allLabel?: string
}

function getPhoneThumb(name: string): string | null {
  const low = name.toLowerCase()
  if (low.includes('unassigned')) return null
  if (low.includes('iphone') || low.includes('ios')) return '/images/phones/iphone.png'
  if (low.includes('redmi') || low.includes('xiaomi') || low.includes('poco')) {
    return '/images/phones/redmi.png'
  }
  return '/images/phones/samsung.png'
}

export function PhoneSelect({
  value,
  onChange,
  options,
  allLabel = 'All Phones',
}: PhoneSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const isFiltered = value !== 'all'
  const selectedThumb = isFiltered ? getPhoneThumb(value) : null
  const totalAccountsCount = options.reduce((sum, o) => sum + (o.count ?? 0), 0)

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
          isFiltered
            ? 'bg-[#FFF8F6] border-[#EE4D2D]/50 text-[#EE4D2D] dark:bg-[#EE4D2D]/10 dark:border-[#EE4D2D]/50 dark:text-[#FF8566]'
            : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
        }`}
      >
        {selectedThumb ? (
          <img
            src={selectedThumb}
            alt=""
            className="w-4 h-4 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
          />
        ) : (
          <Smartphone
            className={`w-3.5 h-3.5 shrink-0 ${
              isFiltered ? 'text-[#EE4D2D] dark:text-[#FF8566]' : 'text-slate-400'
            }`}
          />
        )}

        <span className="truncate max-w-[130px]">
          {isFiltered ? value : allLabel}
        </span>

        {!isFiltered && (
          <span className="px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums-inter">
            {options.length}
          </span>
        )}

        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Filter by phone"
          className="absolute left-0 mt-1.5 w-60 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-xl z-40 p-1.5 max-h-72 overflow-y-auto"
        >
          <button
            type="button"
            role="option"
            aria-selected={value === 'all'}
            onClick={() => {
              onChange('all')
              setOpen(false)
            }}
            className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              value === 'all'
                ? 'bg-[#FFF5F2] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF8566]'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 shrink-0 opacity-75" />
              <span className="truncate">{allLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 shrink-0">
              {totalAccountsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums-inter">
                  {totalAccountsCount}
                </span>
              )}
              {value === 'all' && <Check className="w-3.5 h-3.5 text-[#EE4D2D]" />}
            </span>
          </button>

          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          {options.map((opt) => {
            const thumb = getPhoneThumb(opt.name)
            const selected = value === opt.name
            return (
              <button
                key={opt.name}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.name)
                  setOpen(false)
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#FFF5F2] text-[#EE4D2D] font-semibold dark:bg-[#EE4D2D]/15 dark:text-[#FF8566]'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt=""
                      className="w-5 h-5 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                      <Smartphone className="w-3 h-3 text-slate-400" />
                    </span>
                  )}
                  <span className="truncate">{opt.name}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 shrink-0">
                  {opt.count !== undefined && (
                    <span className="px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums-inter">
                      {opt.count}
                    </span>
                  )}
                  {selected && <Check className="w-3.5 h-3.5 text-[#EE4D2D]" />}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
