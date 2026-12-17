interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
}

export function BrandLogo({ size = 'md', showText = true }: BrandLogoProps) {
  const iconSize = size === 'lg' ? 'w-14 h-14 rounded-2xl' : size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl'
  const svgSize = size === 'lg' ? 32 : size === 'sm' ? 18 : 22

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} flex items-center justify-center shrink-0 bg-gradient-to-br from-[#FF6433] to-[#EE4D2D] shadow-[0_6px_16px_-4px_rgba(238,77,45,0.4)] ring-1 ring-white/25`}
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="16" cy="16" r="11.5" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.2" />
          <circle cx="16" cy="16" r="8.2" stroke="#FBBF24" strokeWidth="1" strokeDasharray="2 2" />
          <path
            d="M19.2 12.6C18.5 11.7 17.3 11.3 15.9 11.3C14 11.3 12.8 12.2 12.8 13.5C12.8 14.9 14.1 15.4 16.1 15.8C18.2 16.2 19.6 16.8 19.6 18.6C19.6 20.2 18.1 21.2 15.9 21.2C14.2 21.2 12.9 20.5 12.2 19.4"
            stroke="#D97706"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path d="M16 9.6V11.2M16 21.2V22.8" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className="font-bold text-slate-900 dark:text-white tracking-tight leading-none text-[16px]">
            Shopee Coin
          </span>
          <span className="mt-1 inline-flex w-fit items-center text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF7A52] leading-none uppercase">
            MANAGER
          </span>
        </div>
      )}
    </div>
  )
}
