import type { ReactNode } from 'react'
import {
  Clock,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  RefreshCw,
  Settings,
  Smartphone,
  Sun,
  Ticket,
  Users,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { formatVietnamHeaderDate } from '../../lib/date'
import type { ActiveTab } from '../../types'
import { BrandLogo } from '../common/BrandLogo'

interface AppShellProps {
  children: ReactNode
}

const TAB_TITLES: Record<ActiveTab, string> = {
  dashboard: 'Overview',
  phones: 'Phones & Accounts',
  farming: 'Accounts & Coins',
  accounts: 'Accounts & Coins',
  vouchers: 'Voucher Tracker',
  products: 'Saved Products',
  'best-deal': 'Best Deal Finder',
  settings: 'Settings & Backup',
}

export function AppShell({ children }: AppShellProps) {
  const user = useAppStore((s) => s.user)
  const isDemoMode = useAppStore((s) => s.isDemoMode)
  const isLocalAdmin = useAppStore((s) => s.isLocalAdmin)
  const exitDemoMode = useAppStore((s) => s.exitDemoMode)
  const phones = useAppStore((s) => s.phones)
  const accounts = useAppStore((s) => s.accounts)
  const savedProducts = useAppStore((s) => s.savedProducts)

  const activeTab = useAppStore((s) => s.activeTab)
  const setActiveTab = useAppStore((s) => s.setActiveTab)
  const darkMode = useAppStore((s) => s.darkMode)
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const togglePrivacyMode = useAppStore((s) => s.togglePrivacyMode)
  const isSyncing = useAppStore((s) => s.isSyncing)
  const fetchAllData = useAppStore((s) => s.fetchAllData)
  const signOut = useAppStore((s) => s.signOut)

  const unusedVoucherCount = accounts.filter((acc) => !acc.voucherUsed).length
  const dateLabel = formatVietnamHeaderDate()
  const userInitial = (user?.email ?? 'S').charAt(0).toUpperCase()

  const navItems: Array<{
    id: ActiveTab
    label: string
    mobileLabel: string
    icon: typeof LayoutDashboard
    badge?: number
    mutedCount?: number
  }> = [
    { id: 'dashboard', label: 'Overview', mobileLabel: 'Overview', icon: LayoutDashboard },
    {
      id: 'phones',
      label: 'Phones',
      mobileLabel: 'Phones',
      icon: Smartphone,
      mutedCount: phones.length,
    },
    {
      id: 'accounts',
      label: 'Accounts & Coins',
      mobileLabel: 'Accounts',
      icon: Users,
      mutedCount: accounts.length,
    },
    {
      id: 'vouchers',
      label: 'Vouchers',
      mobileLabel: 'Vouchers',
      icon: Ticket,
      mutedCount: unusedVoucherCount,
    },
    {
      id: 'products',
      label: 'Products',
      mobileLabel: 'Products',
      icon: Package,
      mutedCount: savedProducts.length,
    },
  ]

  return (
    <div className="min-h-screen lg:h-dvh lg:overflow-hidden bg-[#F7F7F5] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex overflow-x-hidden">
      {/* Desktop Fixed Left Sidebar (248px) */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-[248px] bg-white dark:bg-[#111726] border-r border-slate-900/[0.07] dark:border-slate-800 z-40 flex-col justify-between">
        <div className="flex flex-col">
          <div className="h-13 px-4 flex items-center border-b border-slate-100 dark:border-slate-800/80">
            <BrandLogo size="md" showText />
          </div>

          <nav className="flex flex-col gap-1 p-3 mt-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#FFF1EE] text-[#EE4D2D] font-semibold dark:bg-[#EE4D2D]/15 dark:text-[#FF7A52] shadow-2xs'
                      : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className="tabular-nums-inter text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EE4D2D] text-white leading-tight">
                      {item.badge}
                    </span>
                  )}
                  {item.mutedCount !== undefined && item.mutedCount > 0 && (
                    <span
                      className={`tabular-nums-inter text-[11px] font-semibold px-2 py-0.5 rounded-full leading-tight ${
                        isActive
                          ? 'bg-[#EE4D2D] text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {item.mutedCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Footer */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#FFF1EE] text-[#EE4D2D] font-semibold dark:bg-[#EE4D2D]/15 dark:text-[#FF7A52]'
                : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
            }`}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            <span>Settings &amp; Backup</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 w-full lg:pl-[248px] flex flex-col min-w-0 lg:h-dvh lg:overflow-hidden">
        {isDemoMode && !isLocalAdmin && (
          <div className="bg-gradient-to-r from-amber-500 to-[#EE4D2D] text-white px-3 sm:px-6 py-1.5 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium min-w-0">
              Viewing <strong>Demo Mode</strong> — sample data.
            </span>
            <button
              type="button"
              onClick={exitDemoMode}
              className="px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 font-semibold transition-colors shrink-0 cursor-pointer"
            >
              Sign in →
            </button>
          </div>
        )}

        {/* Top Sticky Utility Bar (Desktop 52px, Mobile 48px) */}
        <header className="sticky top-0 z-30 shrink-0 h-12 lg:h-13 bg-white/85 dark:bg-[#111726]/85 backdrop-blur-md border-b border-slate-900/[0.07] dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-2 pt-safe w-full min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="lg:hidden shrink-0">
              <BrandLogo size="sm" showText={false} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[15px] sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate leading-tight">
                {TAB_TITLES[activeTab]}
              </h1>
              <p className="lg:hidden text-[10px] font-medium text-emerald-600 dark:text-emerald-400 leading-none mt-0.5 truncate">
                {isLocalAdmin ? 'Local Account' : isDemoMode ? 'Demo Mode' : 'Synced'}
              </p>
            </div>
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 tabular-nums-inter shrink-0">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {dateLabel}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchAllData(true)}
              disabled={isSyncing}
              title="Sync data now"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer"
              aria-label="Sync"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-[#EE4D2D]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={togglePrivacyMode}
              title={privacyMode ? 'Showing masked info' : 'Mask account names & phones'}
              className={`flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                privacyMode
                  ? 'border-[#EE4D2D]/40 bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF7A52]'
                  : 'border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
              aria-label="Toggle privacy mode"
            >
              {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span className="hidden sm:inline">{privacyMode ? 'Masked' : 'Privacy'}</span>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer"
              aria-label="Toggle light/dark theme"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              title="Settings & Backup"
              className={`lg:hidden w-8 h-8 rounded-xl border transition-colors flex items-center justify-center cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-[#EE4D2D]/40 bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15'
                  : 'border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 pl-1.5 pr-1 py-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-[#FF6433] to-[#EE4D2D] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {userInitial}
              </div>
              <div className="hidden sm:block leading-tight pr-0.5 max-w-[150px]">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {privacyMode ? '••••••' : user?.email ?? 'Signed in'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isLocalAdmin
                        ? 'bg-emerald-500'
                        : isDemoMode
                          ? 'bg-amber-500'
                          : isSyncing
                            ? 'bg-amber-400 animate-pulse'
                            : 'bg-emerald-500'
                    }`}
                  />
                  <span>
                    {isLocalAdmin
                      ? 'Local Account'
                      : isDemoMode
                        ? 'Demo Mode'
                        : isSyncing
                          ? 'Syncing...'
                          : 'Synced'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                title={isDemoMode && !isLocalAdmin ? 'Exit Demo' : 'Sign out'}
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 min-h-0 w-full min-w-0 max-w-[1640px] mx-auto px-3 sm:px-6 py-3 sm:py-4 pb-24 lg:pb-4 flex flex-col lg:overflow-hidden">
          {children}
        </main>
      </div>

      {/* Mobile Frosted Glass Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#111726]/94 backdrop-blur-md border-t border-slate-900/[0.08] dark:border-slate-800 pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-6 h-16 max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#EE4D2D] dark:text-[#FF7A52] font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EE4D2D] text-white text-[10px] font-bold flex items-center justify-center tabular-nums-inter">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full px-1">{item.mobileLabel}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
