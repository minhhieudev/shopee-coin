import type { ReactNode } from 'react'
import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'

const EMPTY_SENTINEL = '__radix_empty__'

export interface AppSelectOption {
  value: string
  label: string
  badge?: string | number
  icon?: ReactNode
  imageSrc?: string
}

interface AppSelectProps {
  value: string
  onChange: (value: string) => void
  options: AppSelectOption[]
  placeholder?: string
  ariaLabel?: string
  size?: 'sm' | 'md' | 'lg'
  align?: 'start' | 'end'
  className?: string
  contentClassName?: string
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 px-2 text-xs rounded-lg',
  md: 'h-8 px-2.5 text-xs rounded-lg',
  lg: 'h-10 px-3 text-sm rounded-xl',
}

/** Returns matching illustration path for a phone name (Samsung, Redmi/Xiaomi, or iPhone). */
export function getPhoneThumb(name: string): string | null {
  const low = name.toLowerCase()
  if (!low.trim() || low.includes('unassigned')) return null
  if (low.includes('iphone') || low.includes('ios')) return '/images/phones/iphone.png'
  if (low.includes('redmi') || low.includes('xiaomi') || low.includes('poco')) {
    return '/images/phones/redmi.png'
  }
  return '/images/phones/samsung.png'
}

export function AppSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  size = 'md',
  align = 'start',
  className = '',
  contentClassName = '',
}: AppSelectProps) {
  const toRadixValue = (v: string) => (v === '' ? EMPTY_SENTINEL : v)
  const fromRadixValue = (v: string) => (v === EMPTY_SENTINEL ? '' : v)

  const selectedOption = options.find((opt) => opt.value === value)

  return (
    <Select.Root
      value={toRadixValue(value)}
      onValueChange={(next) => onChange(fromRadixValue(next))}
    >
      <Select.Trigger
        aria-label={ariaLabel}
        className={`inline-flex items-center justify-between gap-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#EE4D2D] data-[state=open]:border-[#EE4D2D] transition-colors cursor-pointer ${SIZE_CLASSES[size]} ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.imageSrc ? (
            <img
              src={selectedOption.imageSrc}
              alt=""
              className="w-4 h-4 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
            />
          ) : selectedOption?.icon ? (
            <span className="shrink-0 flex items-center opacity-80">{selectedOption.icon}</span>
          ) : null}
          <Select.Value placeholder={placeholder}>
            {selectedOption ? selectedOption.label : placeholder}
          </Select.Value>
        </span>

        <Select.Icon asChild>
          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-150" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          align={align}
          className={`z-[100] min-w-[var(--radix-select-trigger-width)] max-h-72 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-xl p-1.5 ${contentClassName}`}
        >
          <Select.Viewport className="space-y-0.5">
            {options.map((opt) => (
              <Select.Item
                key={opt.value === '' ? EMPTY_SENTINEL : opt.value}
                value={toRadixValue(opt.value)}
                className="relative flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none outline-none transition-colors data-[highlighted]:bg-slate-50 dark:data-[highlighted]:bg-slate-800/70 data-[state=checked]:bg-[#FFF5F2] data-[state=checked]:text-[#EE4D2D] data-[state=checked]:font-semibold dark:data-[state=checked]:bg-[#EE4D2D]/15 dark:data-[state=checked]:text-[#FF8566]"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {opt.imageSrc ? (
                    <img
                      src={opt.imageSrc}
                      alt=""
                      className="w-4 h-4 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
                    />
                  ) : opt.icon ? (
                    <span className="shrink-0 flex items-center opacity-80">{opt.icon}</span>
                  ) : null}
                  <Select.ItemText>{opt.label}</Select.ItemText>
                </span>

                <span className="inline-flex items-center gap-1.5 shrink-0">
                  {opt.badge !== undefined && (
                    <span className="px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums-inter">
                      {opt.badge}
                    </span>
                  )}
                  <Select.ItemIndicator>
                    <Check className="w-3.5 h-3.5 text-[#EE4D2D]" />
                  </Select.ItemIndicator>
                </span>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
