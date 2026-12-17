import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpDown,
  Calendar,
  Clock,
  Search,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  getAccountMonogram,
  maskAccountName,
  maskEmail,
  maskPhone,
} from '../../lib/calculator'
import { formatDateTime, formatTimeSince } from '../../lib/date'
import { PhoneSelect } from '../common/PhoneSelect'
import { ToggleSwitch } from '../common/ToggleSwitch'

type VoucherFilterMode = 'all' | 'unused' | 'used'
type TimeSortMode = 'default' | 'oldest' | 'newest'

function getDaysSinceInfo(
  iso: string | null | undefined,
  now: Date,
): {
  value: number
  unit: string
  numCls: string
  textCls: string
} | null {
  if (!iso) return null
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return null
  const days = Math.max(0, Math.floor((now.getTime() - ts) / 86_400_000))
  if (days === 0) {
    return {
      value: 0,
      unit: 'Today',
      numCls:
        'border border-green-500 bg-transparent text-green-600 dark:border-green-400 dark:text-green-400',
      textCls: 'text-green-600 dark:text-green-400',
    }
  }
  if (days <= 2) {
    return {
      value: days,
      unit: days === 1 ? 'day ago' : 'days ago',
      numCls:
        'border border-sky-500 bg-transparent text-sky-600 dark:border-sky-400 dark:text-sky-400',
      textCls: 'text-sky-700 dark:text-sky-300',
    }
  }
  if (days <= 6) {
    return {
      value: days,
      unit: 'days ago',
      numCls:
        'border border-amber-500 bg-transparent text-amber-600 dark:border-amber-400 dark:text-amber-400',
      textCls: 'text-amber-700 dark:text-amber-300',
    }
  }
  if (days < 30) {
    return {
      value: days,
      unit: 'days ago',
      numCls: 'bg-rose-500 border border-rose-500 text-white shadow-2xs',
      textCls: 'text-rose-600 dark:text-rose-400',
    }
  }
  if (days < 365) {
    const months = Math.floor(days / 30)
    return {
      value: months,
      unit: months === 1 ? 'month ago' : 'months ago',
      numCls: 'bg-rose-500 border border-rose-500 text-white shadow-2xs',
      textCls: 'text-rose-600 dark:text-rose-400',
    }
  }
  const years = Math.floor(days / 365)
  return {
    value: years,
    unit: years === 1 ? 'year ago' : 'years ago',
    numCls: 'bg-rose-600 border border-rose-600 text-white shadow-2xs',
    textCls: 'text-rose-700 dark:text-rose-300',
  }
}

export function VouchersView() {
  const phones = useAppStore((s) => s.phones)
  const accounts = useAppStore((s) => s.accounts)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const markAccountVoucherUsed = useAppStore((s) => s.markAccountVoucherUsed)
  const resetAccountVoucherUsed = useAppStore((s) => s.resetAccountVoucherUsed)
  const setSelectedDrawerAccountId = useAppStore((s) => s.setSelectedDrawerAccountId)

  const [search, setSearch] = useState('')
  const [phoneFilter, setPhoneFilter] = useState('all')
  const [filterMode, setFilterMode] = useState<VoucherFilterMode>('all')
  const [timeSort, setTimeSort] = useState<TimeSortMode>('default')
  const [now, setNow] = useState(() => new Date())
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const phoneOptions = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of phones) {
      const name = p.name.trim()
      if (name) map.set(name, 0)
    }
    for (const a of accounts) {
      const name = a.deviceName?.trim() || 'Unassigned Phone'
      map.set(name, (map.get(name) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  }, [phones, accounts])

  const kpi = useMemo(() => {
    let usedCount = 0
    let unusedCount = 0

    for (const acc of accounts) {
      if (acc.voucherUsed) usedCount++
      else unusedCount++
    }

    const total = accounts.length
    const usedPct = total > 0 ? Math.round((usedCount / total) * 100) : 0
    return { total, usedCount, unusedCount, usedPct }
  }, [accounts])

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = accounts.filter((acc) => {
      if (filterMode === 'used' && !acc.voucherUsed) return false
      if (filterMode === 'unused' && acc.voucherUsed) return false

      const dev = acc.deviceName?.trim() || 'Unassigned Phone'
      if (phoneFilter !== 'all' && dev !== phoneFilter) return false

      if (q) {
        const hit =
          acc.name.toLowerCase().includes(q) ||
          (acc.gmail ?? '').toLowerCase().includes(q) ||
          (acc.username ?? '').toLowerCase().includes(q) ||
          (acc.phoneLast4 ?? '').includes(q) ||
          dev.toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })

    if (timeSort === 'default') return list
    return [...list].sort((a, b) => {
      const tsA = a.voucherUsed && a.lastVoucherUsedAt ? new Date(a.lastVoucherUsedAt).getTime() : NaN
      const tsB = b.voucherUsed && b.lastVoucherUsedAt ? new Date(b.lastVoucherUsedAt).getTime() : NaN
      const validA = !Number.isNaN(tsA)
      const validB = !Number.isNaN(tsB)
      if (!validA && !validB) return 0
      if (!validA) return 1
      if (!validB) return -1
      return timeSort === 'oldest' ? tsA - tsB : tsB - tsA
    })
  }, [accounts, filterMode, phoneFilter, search, timeSort])

  const cycleTimeSort = () => {
    setTimeSort((prev) => (prev === 'default' ? 'oldest' : prev === 'oldest' ? 'newest' : 'default'))
  }

  return (
    <div className="flex flex-col gap-3 w-full min-w-0 lg:h-full lg:min-h-0">
      {/* Single-Row Toolbar & Summary Stats */}
      <div className="shrink-0 card-surface rounded-xl px-3 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
          <div className="relative w-full sm:w-72 lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search account name, Gmail..."
              className="w-full h-8 pl-9 pr-16 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D]"
            />
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              CTRL+K
            </kbd>
          </div>

          <PhoneSelect
            value={phoneFilter}
            onChange={setPhoneFilter}
            options={phoneOptions}
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 gap-0.5">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums-inter ${
                filterMode === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              All ({kpi.total})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unused')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer tabular-nums-inter ${
                filterMode === 'unused'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <span>Not Used</span>
              <span className="px-1.5 py-0.2 rounded-full bg-[#EE4D2D] text-white text-[10px] leading-tight">
                {kpi.unusedCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('used')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums-inter ${
                filterMode === 'used'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Used ({kpi.usedCount})
            </button>
          </div>

          <span className="px-2.5 h-7 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 text-xs font-semibold tabular-nums-inter inline-flex items-center">
            {kpi.usedPct}% used
          </span>
        </div>
      </div>

      {/* Desktop Fixed-Viewport Table */}
      {filteredAccounts.length === 0 ? (
        <div className="card-surface rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No accounts match the current filter.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:flex flex-col flex-1 min-h-0 card-surface rounded-2xl overflow-hidden">
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 w-[28%]">Account &amp; Gmail</th>
                    <th className="px-3 py-2.5 w-[16%]">Voucher</th>
                    <th className="px-3 py-2.5 w-[20%]">Marked Date</th>
                    <th className="px-3 py-2.5 w-[20%]">
                      <button
                        type="button"
                        onClick={cycleTimeSort}
                        className={`inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                          timeSort !== 'default' ? 'text-[#EE4D2D]' : ''
                        }`}
                      >
                        <span>Days Since Used</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 text-right w-[16%]">Exact Elapsed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {filteredAccounts.map((acc) => {
                    const mono = getAccountMonogram(acc.name)
                    const isUsed = Boolean(acc.voucherUsed)
                    const hasUsedTime = isUsed && Boolean(acc.lastVoucherUsedAt)
                    const elapsed = hasUsedTime ? formatTimeSince(acc.lastVoucherUsedAt, now) : '—'
                    const exactTime = hasUsedTime ? formatDateTime(acc.lastVoucherUsedAt!) : null
                    const daysInfo = hasUsedTime ? getDaysSinceInfo(acc.lastVoucherUsedAt, now) : null

                    return (
                      <tr
                        key={acc.id}
                        className="transition-colors hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setSelectedDrawerAccountId(acc.id)}
                              className={`w-8 h-8 rounded-full ${mono.colorClass} text-[11px] font-extrabold flex items-center justify-center shrink-0 cursor-pointer tabular-nums-inter`}
                            >
                              {mono.text}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedDrawerAccountId(acc.id)}
                              className="text-left min-w-0 flex-1 group cursor-pointer"
                            >
                              <p className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#EE4D2D] truncate">
                                {maskAccountName(acc.name, privacyMode)}
                              </p>
                              <p className="text-[11px] text-slate-400 tabular-nums-inter truncate">
                                {acc.gmail
                                  ? maskEmail(acc.gmail, privacyMode)
                                  : acc.phoneLast4
                                    ? maskPhone(acc.phoneLast4, privacyMode)
                                    : acc.username || 'No Gmail'}
                                {acc.deviceName ? ` · ${acc.deviceName}` : ''}
                              </p>
                            </button>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <ToggleSwitch
                              checked={isUsed}
                              label={`Toggle voucher used for ${acc.name}`}
                              onChange={(next) =>
                                void (next
                                  ? markAccountVoucherUsed(acc.id)
                                  : resetAccountVoucherUsed(acc.id))
                              }
                            />
                            <span
                              className={`text-xs font-semibold ${
                                isUsed
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {isUsed ? 'Used' : 'Not Used'}
                            </span>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 whitespace-nowrap tabular-nums-inter">
                          {exactTime ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {exactTime}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-3 py-2.5 whitespace-nowrap tabular-nums-inter">
                          {daysInfo ? (
                            <div className="inline-flex items-center gap-2">
                              <span
                                className={`min-w-[34px] h-7 px-2 rounded-lg text-sm font-extrabold inline-flex items-center justify-center shrink-0 ${daysInfo.numCls}`}
                              >
                                {daysInfo.value}
                              </span>
                              <span className={`text-xs font-bold leading-none ${daysInfo.textCls}`}>
                                {daysInfo.unit}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums-inter">
                          {hasUsedTime ? (
                            <span className="inline-flex items-center justify-end gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {elapsed}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="shrink-0 px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#131A2A] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums-inter">
              <span>
                Showing <strong className="text-slate-800 dark:text-white">{filteredAccounts.length}</strong>{' '}
                accounts ·{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">{kpi.usedCount}</strong> used ·{' '}
                <strong className="text-[#EE4D2D] dark:text-[#FF8566]">{kpi.unusedCount}</strong> not used
              </span>
              <span>
                {timeSort === 'default'
                  ? 'Click "Days Since Used" to sort'
                  : timeSort === 'oldest'
                    ? 'Sorted: oldest first'
                    : 'Sorted: newest first'}
              </span>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredAccounts.map((acc) => {
              const isUsed = Boolean(acc.voucherUsed)
              const hasUsedTime = isUsed && Boolean(acc.lastVoucherUsedAt)
              const daysInfo = hasUsedTime ? getDaysSinceInfo(acc.lastVoucherUsedAt, now) : null
              return (
                <div key={acc.id} className="card-surface rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDrawerAccountId(acc.id)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {maskAccountName(acc.name, privacyMode)}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {acc.gmail ? maskEmail(acc.gmail, privacyMode) : acc.deviceName || '—'}
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-semibold ${
                          isUsed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {isUsed ? 'Used' : 'Not Used'}
                      </span>
                      <ToggleSwitch
                        checked={isUsed}
                        label={`Mobile toggle voucher used for ${acc.name}`}
                        onChange={(next) =>
                          void (next
                            ? markAccountVoucherUsed(acc.id)
                            : resetAccountVoucherUsed(acc.id))
                        }
                      />
                    </div>
                  </div>

                  {hasUsedTime && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs tabular-nums-inter">
                      <div className="flex items-center gap-2">
                        {daysInfo && (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`min-w-[26px] h-5.5 px-1.5 rounded-md text-xs font-extrabold inline-flex items-center justify-center ${daysInfo.numCls}`}
                            >
                              {daysInfo.value}
                            </span>
                            <span className={`text-[11px] font-bold ${daysInfo.textCls}`}>
                              {daysInfo.unit}
                            </span>
                          </span>
                        )}
                        <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeSince(acc.lastVoucherUsedAt, now)}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(acc.lastVoucherUsedAt!)}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
