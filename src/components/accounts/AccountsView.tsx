import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpDown,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  FileSpreadsheet,
  Gauge,
  Pencil,
  Plus,
  Search,
  Smartphone,
  Square,
  Tag,
  Ticket,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  exportAccountsToCsv,
  formatNumber,
  getAccountMonogram,
  maskAccountName,
  maskEmail,
  maskPhone,
} from '../../lib/calculator'
import {
  formatShortDate,
  formatTimeSince,
  getVietnamMonthKey,
  isCoinsExpiringSoon,
  isMonthlyCoinLimitReached,
} from '../../lib/date'
import type { AccountStatus, ShopeeAccount } from '../../types'
import { AppSelect, getPhoneThumb } from '../common/AppSelect'

interface AccountsViewProps {
  onOpenAccountModal: (acc?: ShopeeAccount | null) => void
  onOpenBulkImport: () => void
}

const STATUS_META: Record<
  AccountStatus,
  { label: string; dot: string; badge: string }
> = {
  active: {
    label: 'Active',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  limited: {
    label: 'Limited',
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  },
  paused: {
    label: 'Paused',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  banned: {
    label: 'Banned',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
}

function getTotalCoinsBadgeStyle(total: number): string {
  if (total >= 100_000) {
    return 'border-amber-500/80 bg-gradient-to-r from-amber-100/90 via-yellow-50 to-amber-50 text-amber-700 shadow-xs ring-1 ring-amber-400/30 dark:border-amber-400/70 dark:from-amber-500/25 dark:via-yellow-500/15 dark:to-amber-950/30 dark:text-amber-300'
  }
  if (total >= 50_000) {
    return 'border-amber-400/80 bg-gradient-to-r from-amber-50/90 to-yellow-50/70 text-amber-700 dark:border-amber-500/55 dark:from-amber-950/40 dark:to-yellow-950/20 dark:text-amber-300'
  }
  if (total > 0) {
    return 'border-amber-300/80 bg-amber-50/45 text-amber-700/90 dark:border-amber-700/60 dark:bg-amber-950/20 dark:text-amber-300/90'
  }
  return 'border-transparent text-slate-400'
}

function getShortPhoneLabel(name: string): string {
  const trimmed = name.trim()
  const samsungMatch = trimmed.match(/^samsung\s+(.+)$/i)
  if (samsungMatch) return `Sam ${samsungMatch[1]}`
  const redmiMatch = trimmed.match(/^redmi\s+note\s+(\d+)\s*pro$/i)
  if (redmiMatch) return `Redmi ${redmiMatch[1]} Pro`
  const iphonePlusMatch = trimmed.match(/^iphone\s+(\d+)\s*plus$/i)
  if (iphonePlusMatch) return `iPhone ${iphonePlusMatch[1]}+`
  const iphoneMatch = trimmed.match(/^iphone\s+(.+)$/i)
  if (iphoneMatch) return `iPhone ${iphoneMatch[1]}`
  return trimmed.length > 14 ? `${trimmed.slice(0, 13)}…` : trimmed
}

function getPhoneBrandOrder(name: string): number {
  const low = name.toLowerCase()
  if (low.includes('redmi') || low.includes('xiaomi') || low.includes('poco')) return 0
  if (low.includes('iphone') || low.includes('ios')) return 1
  if (low.includes('samsung')) return 2
  return 3
}

function getPhonePillStyle(name: string, active: boolean): string {
  const low = name.toLowerCase()
  if (low.includes('iphone') || low.includes('ios')) {
    return active
      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
      : 'bg-white dark:bg-slate-900 border-indigo-500/80 text-indigo-700 hover:bg-indigo-50/70 dark:border-indigo-400/70 dark:text-indigo-300 dark:hover:bg-indigo-950/30'
  }
  if (low.includes('redmi') || low.includes('xiaomi') || low.includes('poco')) {
    return active
      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
      : 'bg-white dark:bg-slate-900 border-emerald-500/85 text-emerald-700 hover:bg-emerald-50/70 dark:border-emerald-400/70 dark:text-emerald-300 dark:hover:bg-emerald-950/30'
  }
  return active
    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
    : 'bg-white dark:bg-slate-900 border-sky-500/80 text-sky-700 hover:bg-sky-50/70 dark:border-sky-400/70 dark:text-sky-300 dark:hover:bg-sky-950/30'
}

export function AccountsView({
  onOpenAccountModal,
  onOpenBulkImport,
}: AccountsViewProps) {
  const phones = useAppStore((s) => s.phones)
  const accounts = useAppStore((s) => s.accounts)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const updateAccount = useAppStore((s) => s.updateAccount)
  const setAccountBalance = useAppStore((s) => s.setAccountBalance)
  const setAccountWithdrawnCoins = useAppStore((s) => s.setAccountWithdrawnCoins)
  const setAccountWithdrawnExpiry = useAppStore((s) => s.setAccountWithdrawnExpiry)
  const bulkSetAccountVoucherUsed = useAppStore((s) => s.bulkSetAccountVoucherUsed)
  const setAccountMonthlyLimitReached = useAppStore((s) => s.setAccountMonthlyLimitReached)
  const bulkSetAccountMonthlyLimit = useAppStore((s) => s.bulkSetAccountMonthlyLimit)
  const bulkUpdateAccounts = useAppStore((s) => s.bulkUpdateAccounts)
  const bulkDeleteAccounts = useAppStore((s) => s.bulkDeleteAccounts)
  const deleteAccount = useAppStore((s) => s.deleteAccount)
  const setSelectedDrawerAccountId = useAppStore((s) => s.setSelectedDrawerAccountId)
  const pushToast = useAppStore((s) => s.pushToast)

  const [search, setSearch] = useState('')
  const [deviceFilter, setDeviceFilter] = useState('all')
  const [expiringOnly, setExpiringOnly] = useState(false)
  const [limitOnly, setLimitOnly] = useState(false)
  const [sortBy, setSortBy] = useState<'default' | 'name' | 'unwithdrawn' | 'withdrawn' | 'total'>('default')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20)
  const [page, setPage] = useState(1)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [editingBalanceId, setEditingBalanceId] = useState<string | null>(null)
  const [editingBalanceVal, setEditingBalanceVal] = useState('')
  const [editingWithdrawnId, setEditingWithdrawnId] = useState<string | null>(null)
  const [editingWithdrawnVal, setEditingWithdrawnVal] = useState('')
  const [editingExpiryId, setEditingExpiryId] = useState<string | null>(null)
  const [editingExpiryVal, setEditingExpiryVal] = useState('')
  const [editingGmailId, setEditingGmailId] = useState<string | null>(null)
  const [editingGmailVal, setEditingGmailVal] = useState('')
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null)
  const [editingRowId, setEditingRowId] = useState<string | null>(null)
  const [rowDraft, setRowDraft] = useState({
    gmail: '',
    deviceName: '',
    coinBalance: '0',
    withdrawnCoins: '0',
    withdrawnExpiringDate: '',
  })

  const [bulkTagInputOpen, setBulkTagInputOpen] = useState(false)
  const [bulkTagValue, setBulkTagValue] = useState('')
  const [bulkStatusMenuOpen, setBulkStatusMenuOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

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

  const deviceOptions = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of phones) {
      const name = p.name.trim()
      if (name) map.set(name, 0)
    }
    for (const a of accounts) {
      const name = a.deviceName?.trim()
      if (name) map.set(name, (map.get(name) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        const rankDiff = getPhoneBrandOrder(a.name) - getPhoneBrandOrder(b.name)
        if (rankDiff !== 0) return rankDiff
        return a.name.localeCompare(b.name, 'en', { numeric: true })
      })
  }, [phones, accounts])

  const rowPhoneOptions = useMemo(
    () => [
      {
        value: '',
        label: 'Unassigned',
        icon: <Smartphone className="w-3.5 h-3.5 text-slate-400" />,
      },
      ...deviceOptions.map((d) => ({
        value: d.name,
        label: d.name,
        badge: d.count,
        imageSrc: getPhoneThumb(d.name) ?? undefined,
      })),
    ],
    [deviceOptions],
  )

  const kpi = useMemo(() => {
    let expiringAccountsCount = 0
    let monthlyLimitCount = 0

    for (const a of accounts) {
      if (isCoinsExpiringSoon(a)) {
        expiringAccountsCount++
      }
      if (isMonthlyCoinLimitReached(a)) {
        monthlyLimitCount++
      }
    }

    return {
      expiringAccountsCount,
      monthlyLimitCount,
    }
  }, [accounts])

  const handleSort = (col: 'name' | 'unwithdrawn' | 'withdrawn' | 'total') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortBy(col)
      setSortDir(col === 'name' ? 'asc' : 'desc')
    }
  }

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = accounts.filter((acc) => {
      const dev = acc.deviceName?.trim() || 'Unassigned Phone'
      if (deviceFilter !== 'all' && dev !== deviceFilter) return false
      if (expiringOnly && !isCoinsExpiringSoon(acc)) return false
      if (limitOnly && !isMonthlyCoinLimitReached(acc)) return false
      if (q) {
        const hit =
          acc.name.toLowerCase().includes(q) ||
          (acc.gmail ?? '').toLowerCase().includes(q) ||
          (acc.username ?? '').toLowerCase().includes(q) ||
          (acc.phoneLast4 ?? '').includes(q) ||
          (acc.notes ?? '').toLowerCase().includes(q) ||
          dev.toLowerCase().includes(q) ||
          acc.tags.some((t) => t.toLowerCase().includes(q))
        if (!hit) return false
      }
      return true
    })

    if (sortBy === 'default') return filtered

    const dir = sortDir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name, 'en') * dir
      }
      if (sortBy === 'unwithdrawn') {
        return ((a.coinBalance || 0) - (b.coinBalance || 0)) * dir
      }
      if (sortBy === 'withdrawn') {
        return ((a.withdrawnCoins ?? 0) - (b.withdrawnCoins ?? 0)) * dir
      }
      const totA = (a.coinBalance || 0) + (a.withdrawnCoins ?? 0)
      const totB = (b.coinBalance || 0) + (b.withdrawnCoins ?? 0)
      return (totA - totB) * dir
    })
  }, [accounts, search, deviceFilter, expiringOnly, limitOnly, sortBy, sortDir])

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedAccounts = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAccounts.slice(start, start + pageSize)
  }, [filteredAccounts, safePage, pageSize])

  const filteredTotals = useMemo(() => {
    let unwithdrawn = 0
    let withdrawn = 0
    for (const a of filteredAccounts) {
      unwithdrawn += Math.max(0, a.coinBalance || 0)
      withdrawn += Math.max(0, a.withdrawnCoins ?? 0)
    }
    return { unwithdrawn, withdrawn }
  }, [filteredAccounts])

  useEffect(() => {
    setPage(1)
  }, [search, deviceFilter, expiringOnly, limitOnly, sortBy, sortDir, pageSize])

  const selectedSet = new Set(selectedIds)
  const allPageSelected =
    paginatedAccounts.length > 0 && paginatedAccounts.every((a) => selectedSet.has(a.id))

  const toggleSelectAll = () => {
    if (allPageSelected) {
      const pageSet = new Set(paginatedAccounts.map((a) => a.id))
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)))
    } else {
      const merged = new Set([...selectedIds, ...paginatedAccounts.map((a) => a.id)])
      setSelectedIds(Array.from(merged))
    }
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const commitInlineBalance = async (acc: ShopeeAccount) => {
    const val = Number.parseInt(editingBalanceVal.replace(/[^\d]/g, ''), 10)
    setEditingBalanceId(null)
    if (!Number.isNaN(val) && val !== acc.coinBalance) {
      await setAccountBalance(acc.id, val, 'Edited inline in Accounts & Coins')
    }
  }

  const commitInlineWithdrawn = async (acc: ShopeeAccount) => {
    const val = Number.parseInt(editingWithdrawnVal.replace(/[^\d]/g, ''), 10)
    setEditingWithdrawnId(null)
    if (!Number.isNaN(val) && val !== (acc.withdrawnCoins ?? 0)) {
      await setAccountWithdrawnCoins(acc.id, val, 'Edited withdrawn coins in Accounts & Coins')
    }
  }

  const commitInlineGmail = async (acc: ShopeeAccount) => {
    const next = editingGmailVal.trim() || null
    setEditingGmailId(null)
    if (next !== (acc.gmail ?? null)) {
      await updateAccount(acc.id, { gmail: next })
      pushToast('success', next ? `Updated Gmail to "${next}".` : `Cleared Gmail for "${acc.name}".`)
    }
  }

  const startRowEdit = (acc: ShopeeAccount) => {
    setEditingBalanceId(null)
    setEditingWithdrawnId(null)
    setEditingExpiryId(null)
    setEditingGmailId(null)
    setEditingPhoneId(null)
    setEditingRowId(acc.id)
    setRowDraft({
      gmail: acc.gmail ?? '',
      deviceName: acc.deviceName ?? '',
      coinBalance: String(acc.coinBalance ?? 0),
      withdrawnCoins: String(acc.withdrawnCoins ?? 0),
      withdrawnExpiringDate: acc.withdrawnExpiringDate?.slice(0, 10) ?? '',
    })
  }

  const saveRowEdit = async (acc: ShopeeAccount) => {
    const cleanGmail = rowDraft.gmail.trim() || null
    const cleanDevice = rowDraft.deviceName.trim() || null
    const nextUn = Math.max(0, Number.parseInt(rowDraft.coinBalance.replace(/[^\d]/g, ''), 10) || 0)
    const nextWd = Math.max(0, Number.parseInt(rowDraft.withdrawnCoins.replace(/[^\d]/g, ''), 10) || 0)
    const nextExp = nextWd > 0 ? rowDraft.withdrawnExpiringDate.trim() || null : null

    setEditingRowId(null)

    await updateAccount(acc.id, {
      gmail: cleanGmail,
      deviceName: cleanDevice,
      coinBalance: nextUn,
    })

    if (nextWd !== (acc.withdrawnCoins ?? 0)) {
      await setAccountWithdrawnCoins(acc.id, nextWd, 'Updated inline on row')
    }
    if (nextExp !== (acc.withdrawnExpiringDate ?? null)) {
      await setAccountWithdrawnExpiry(acc.id, nextExp)
    }
    pushToast('success', `Updated "${cleanGmail ?? acc.name}".`)
  }

  const handleBulkTagApply = async () => {
    if (!bulkTagValue.trim()) return
    await bulkUpdateAccounts(selectedIds, { addTag: bulkTagValue.trim() })
    setBulkTagValue('')
    setBulkTagInputOpen(false)
  }

  const handleBulkStatusApply = async (st: AccountStatus) => {
    await bulkUpdateAccounts(selectedIds, { status: st })
    setBulkStatusMenuOpen(false)
  }

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedIds.length} selected accounts?`)) return
    const ok = await bulkDeleteAccounts(selectedIds)
    if (ok) setSelectedIds([])
  }

  const handleExportCsv = () => {
    const csv = exportAccountsToCsv(filteredAccounts)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shopee-accounts-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    pushToast('success', `Exported ${filteredAccounts.length} accounts to CSV.`)
  }

  const startIdx = filteredAccounts.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(filteredAccounts.length, safePage * pageSize)

  return (
    <div className="flex flex-col gap-2 lg:h-full lg:min-h-0">
      {/* Compact Single-Row Search & Actions Toolbar */}
      <div className="shrink-0 card-surface rounded-xl px-2.5 py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap w-full lg:w-auto">
          <div className="relative w-full sm:w-52 lg:w-56 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Gmail..."
              className="w-full h-7 pl-8 pr-14 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-xs focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D]"
            />
            <kbd className="hidden sm:inline-flex items-center px-1 py-0.2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[9px] font-semibold text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none">
              CTRL+K
            </kbd>
          </div>

          <button
            type="button"
            onClick={() => setLimitOnly((prev) => !prev)}
            className={`shrink-0 h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer tabular-nums-inter ${
              limitOnly
                ? 'bg-amber-600 text-white border border-amber-600'
                : 'border border-amber-500/80 bg-transparent text-amber-700 hover:bg-amber-50/70 hover:border-amber-600 dark:border-amber-400/75 dark:text-amber-300 dark:hover:bg-amber-950/30'
            }`}
          >
            <Gauge className="w-3 h-3" />
            Limit Reached ({kpi.monthlyLimitCount})
          </button>

          <button
            type="button"
            onClick={() => setExpiringOnly((prev) => !prev)}
            className={`shrink-0 h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer tabular-nums-inter ${
              expiringOnly
                ? 'bg-rose-600 text-white border border-rose-600'
                : 'border border-rose-600/80 bg-transparent text-rose-700 hover:bg-rose-50/70 hover:border-rose-700 dark:border-rose-400/75 dark:text-rose-300 dark:hover:bg-rose-950/30'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            Expiring (&lt;7d) ({kpi.expiringAccountsCount})
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 lg:ml-auto">
          <button
            type="button"
            onClick={onOpenBulkImport}
            className="shrink-0 px-2.5 h-7 rounded-lg border border-green-500 bg-transparent text-[11px] font-semibold text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3 h-3 text-green-500 dark:text-green-400" />
            Paste Excel / CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredAccounts.length === 0}
            className="shrink-0 px-2.5 h-7 rounded-lg border border-teal-500 bg-transparent text-[11px] font-semibold text-teal-600 hover:bg-teal-50/70 hover:border-teal-600 dark:border-teal-400 dark:text-teal-400 dark:hover:bg-teal-950/30 inline-flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3 h-3 text-teal-500 dark:text-teal-400" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAccountModal(null)}
            className="shrink-0 btn-primary-coral h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* 1-Click Quick Phone Filter Pill Bar (Full-Width Single Row) */}
      <div
        role="group"
        aria-label="Filter by phone"
        className="shrink-0 card-surface rounded-xl p-2 flex items-center gap-1.5 flex-nowrap overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => setDeviceFilter('all')}
          className={`flex-1 justify-center h-8.5 px-2.5 rounded-lg border-[1.5px] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            deviceFilter === 'all'
              ? 'bg-[#EE4D2D] text-white border-[#EE4D2D] shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#EE4D2D]/70 hover:text-[#EE4D2D]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>All</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums-inter ${
              deviceFilter === 'all'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {accounts.length}
          </span>
        </button>

        {deviceOptions.map((opt) => {
          const active = deviceFilter === opt.name
          const thumb = getPhoneThumb(opt.name)
          return (
            <button
              key={opt.name}
              type="button"
              title={opt.name}
              onClick={() => setDeviceFilter(opt.name)}
              className={`flex-1 justify-center h-8.5 px-2.5 rounded-lg border-[1.5px] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${getPhonePillStyle(
                opt.name,
                active,
              )}`}
            >
              {thumb && (
                <img
                  src={thumb}
                  alt=""
                  className="w-3.5 h-3.5 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
                />
              )}
              <span>{getShortPhoneLabel(opt.name)}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums-inter ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Desktop High-Density Table (only table body scrolls) */}
      <div className="hidden md:flex flex-col flex-1 min-h-0 card-surface rounded-2xl overflow-hidden">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="pl-4 pr-2 py-3 w-10">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-slate-400 hover:text-[#EE4D2D] cursor-pointer flex items-center"
                    aria-label="Select all"
                  >
                    {allPageSelected ? (
                      <CheckSquare className="w-4 h-4 text-[#EE4D2D]" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className={`inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                      sortBy === 'name' ? 'text-[#EE4D2D]' : ''
                    }`}
                  >
                    Gmail &amp; Phone
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('unwithdrawn')}
                    className={`inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                      sortBy === 'unwithdrawn' ? 'text-[#EE4D2D]' : ''
                    }`}
                  >
                    Unwithdrawn
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('withdrawn')}
                    className={`inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                      sortBy === 'withdrawn' ? 'text-[#EE4D2D]' : ''
                    }`}
                  >
                    Withdrawn &amp; Expiry
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('total')}
                    className={`inline-flex items-center justify-end gap-1.5 ml-auto hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                      sortBy === 'total' ? 'text-[#EE4D2D]' : ''
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    Total Coins
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-3">Monthly Limit</th>
                <th className="pl-3 pr-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {paginatedAccounts.map((acc) => {
                const isChecked = selectedSet.has(acc.id)
                const isRowEditing = editingRowId === acc.id
                const expWarn = isCoinsExpiringSoon(acc)
                const limitReached = isMonthlyCoinLimitReached(acc)
                const draftUn = isRowEditing
                  ? Math.max(0, Number.parseInt(rowDraft.coinBalance.replace(/[^\d]/g, ''), 10) || 0)
                  : acc.coinBalance || 0
                const draftWd = isRowEditing
                  ? Math.max(0, Number.parseInt(rowDraft.withdrawnCoins.replace(/[^\d]/g, ''), 10) || 0)
                  : acc.withdrawnCoins ?? 0
                const totalCoins = draftUn + draftWd
                const phoneThumb = acc.deviceName ? getPhoneThumb(acc.deviceName) : null
                const mono = getAccountMonogram(acc.name)

                return (
                  <tr
                    key={acc.id}
                    className={`transition-colors ${
                      isRowEditing
                        ? 'bg-amber-50/45 dark:bg-amber-950/15 shadow-[inset_3px_0_0_0_#EE4D2D]'
                        : isChecked
                          ? 'bg-[#FFF8F6] dark:bg-[#EE4D2D]/10 shadow-[inset_3px_0_0_0_#EE4D2D]'
                          : 'hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="pl-4 pr-2 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSelectOne(acc.id)}
                        className="text-slate-400 hover:text-[#EE4D2D] cursor-pointer flex items-center"
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-[#EE4D2D]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDrawerAccountId(acc.id)}
                          className={`w-8 h-8 rounded-lg ${mono.colorClass} text-[11px] font-extrabold flex items-center justify-center shrink-0 cursor-pointer tabular-nums-inter`}
                        >
                          {mono.text}
                        </button>

                        {isRowEditing ? (
                          <div className="min-w-0 flex-1 space-y-1">
                            <input
                              type="email"
                              autoFocus
                              aria-label={`Row edit gmail for ${acc.name}`}
                              value={rowDraft.gmail}
                              onChange={(e) =>
                                setRowDraft((d) => ({ ...d, gmail: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void saveRowEdit(acc)
                                if (e.key === 'Escape') setEditingRowId(null)
                              }}
                              placeholder="Linked Gmail..."
                              className="w-full max-w-[250px] h-7 px-2 rounded-lg border border-[#EE4D2D] bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                            />
                            <div>
                              <AppSelect
                                size="sm"
                                ariaLabel={`Row edit phone for ${acc.name}`}
                                value={rowDraft.deviceName}
                                onChange={(v) => setRowDraft((d) => ({ ...d, deviceName: v }))}
                                options={rowPhoneOptions}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="min-w-0 flex flex-col items-start">
                            {editingGmailId === acc.id ? (
                              <input
                                type="email"
                                autoFocus
                                aria-label={`Gmail input for ${acc.name}`}
                                value={editingGmailVal}
                                onChange={(e) => setEditingGmailVal(e.target.value)}
                                onBlur={() => void commitInlineGmail(acc)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') void commitInlineGmail(acc)
                                  if (e.key === 'Escape') setEditingGmailId(null)
                                }}
                                placeholder="Linked Gmail..."
                                className="w-56 h-7 px-2 rounded-lg border border-[#EE4D2D] bg-white dark:bg-slate-900 text-[13px] font-bold text-slate-900 dark:text-white focus:outline-none"
                              />
                            ) : (
                              <button
                                type="button"
                                aria-label={`Edit gmail for ${acc.name}`}
                                title="Click to edit Gmail"
                                onClick={() => {
                                  setEditingGmailId(acc.id)
                                  setEditingGmailVal(acc.gmail ?? '')
                                }}
                                className="group/mail inline-flex items-center gap-1 text-left px-1.5 -mx-1.5 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer min-w-0 max-w-[250px]"
                              >
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white group-hover/mail:text-[#EE4D2D] truncate">
                                  {acc.gmail
                                    ? maskEmail(acc.gmail, privacyMode)
                                    : maskAccountName(acc.name, privacyMode)}
                                </span>
                                {!acc.gmail && (
                                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                                    (+ Gmail)
                                  </span>
                                )}
                                <Pencil className="w-2.5 h-2.5 text-slate-400 opacity-0 group-hover/mail:opacity-80 shrink-0" />
                              </button>
                            )}

                            <div className="mt-0.5">
                              {editingPhoneId === acc.id ? (
                                <AppSelect
                                  size="sm"
                                  ariaLabel={`Assign phone for ${acc.name}`}
                                  value={acc.deviceName ?? ''}
                                  onChange={(v) => {
                                    setEditingPhoneId(null)
                                    const next = v.trim() || null
                                    if (next !== (acc.deviceName ?? null)) {
                                      void updateAccount(acc.id, { deviceName: next })
                                      pushToast(
                                        'success',
                                        next
                                          ? `Assigned "${acc.gmail ?? acc.name}" to ${next}.`
                                          : `Unassigned phone from "${acc.gmail ?? acc.name}".`,
                                      )
                                    }
                                  }}
                                  options={rowPhoneOptions}
                                />
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Change phone for ${acc.name}`}
                                  title="Click to assign or change phone"
                                  onClick={() => setEditingPhoneId(acc.id)}
                                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-1.5 -mx-1.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                                    acc.deviceName
                                      ? 'text-slate-500 dark:text-slate-400 hover:bg-orange-50/70 hover:text-[#EE4D2D] dark:hover:bg-slate-800'
                                      : 'border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 mx-0 hover:border-[#EE4D2D] hover:text-[#EE4D2D]'
                                  }`}
                                >
                                  {phoneThumb && (
                                    <img
                                      src={phoneThumb}
                                      alt=""
                                      className="w-3.5 h-3.5 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
                                    />
                                  )}
                                  <span>{acc.deviceName || '+ Assign Phone'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      {isRowEditing ? (
                        <input
                          type="number"
                          min={0}
                          aria-label={`Row edit unwithdrawn for ${acc.name}`}
                          value={rowDraft.coinBalance}
                          onChange={(e) =>
                            setRowDraft((d) => ({ ...d, coinBalance: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void saveRowEdit(acc)
                            if (e.key === 'Escape') setEditingRowId(null)
                          }}
                          className="w-24 h-7.5 px-2 rounded-lg border border-amber-400 bg-white dark:bg-slate-900 text-xs font-bold text-right text-amber-700 dark:text-amber-300 tabular-nums-inter focus:outline-none focus:border-[#EE4D2D] ml-auto block"
                        />
                      ) : editingBalanceId === acc.id ? (
                        <input
                          type="number"
                          autoFocus
                          aria-label={`Unwithdrawn coins input for ${acc.name}`}
                          value={editingBalanceVal}
                          onChange={(e) => setEditingBalanceVal(e.target.value)}
                          onBlur={() => void commitInlineBalance(acc)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void commitInlineBalance(acc)
                            if (e.key === 'Escape') setEditingBalanceId(null)
                          }}
                          className="w-24 h-7 px-2 rounded-lg border border-[#EE4D2D] bg-white dark:bg-slate-900 text-xs font-bold text-right text-amber-700 dark:text-amber-300 tabular-nums-inter focus:outline-none ml-auto block"
                        />
                      ) : (
                        <button
                          type="button"
                          aria-label={`Edit unwithdrawn coins for ${acc.name}`}
                          onClick={() => {
                            setEditingBalanceId(acc.id)
                            setEditingBalanceVal(String(acc.coinBalance))
                          }}
                          title="Click to edit unwithdrawn coins"
                          className="group/edit inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 font-bold text-slate-900 dark:text-amber-400 tabular-nums-inter text-xs cursor-pointer"
                        >
                          <span className="w-4 h-4 rounded-full bg-amber-100 dark:bg-amber-950/70 inline-flex items-center justify-center">
                            <Coins className="w-2.5 h-2.5 text-amber-600" />
                          </span>
                          <span>{formatNumber(acc.coinBalance)}</span>
                          <Pencil className="w-3 h-3 text-slate-400 opacity-0 group-hover/edit:opacity-80" />
                        </button>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      {isRowEditing ? (
                        <div className="flex flex-col items-end gap-1">
                          <input
                            type="number"
                            min={0}
                            aria-label={`Row edit withdrawn for ${acc.name}`}
                            value={rowDraft.withdrawnCoins}
                            onChange={(e) =>
                              setRowDraft((d) => ({ ...d, withdrawnCoins: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void saveRowEdit(acc)
                              if (e.key === 'Escape') setEditingRowId(null)
                            }}
                            className="w-24 h-7.5 px-2 rounded-lg border border-emerald-500 bg-white dark:bg-slate-900 text-xs font-bold text-right text-emerald-700 dark:text-emerald-300 tabular-nums-inter focus:outline-none ml-auto block"
                          />
                          {draftWd > 0 && (
                            <input
                              type="date"
                              aria-label={`Row edit expiry for ${acc.name}`}
                              value={rowDraft.withdrawnExpiringDate}
                              onChange={(e) =>
                                setRowDraft((d) => ({
                                  ...d,
                                  withdrawnExpiringDate: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void saveRowEdit(acc)
                                if (e.key === 'Escape') setEditingRowId(null)
                              }}
                              className="h-6.5 px-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-end gap-0.5">
                          {editingWithdrawnId === acc.id ? (
                            <input
                              type="number"
                              autoFocus
                              aria-label={`Withdrawn coins input for ${acc.name}`}
                              value={editingWithdrawnVal}
                              onChange={(e) => setEditingWithdrawnVal(e.target.value)}
                              onBlur={() => void commitInlineWithdrawn(acc)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void commitInlineWithdrawn(acc)
                                if (e.key === 'Escape') setEditingWithdrawnId(null)
                              }}
                              className="w-24 h-7 px-2 rounded-lg border border-emerald-500 bg-white dark:bg-slate-900 text-xs font-bold text-right tabular-nums-inter focus:outline-none ml-auto block"
                            />
                          ) : (
                            <button
                              type="button"
                              aria-label={`Edit withdrawn coins for ${acc.name}`}
                              onClick={() => {
                                setEditingWithdrawnId(acc.id)
                                setEditingWithdrawnVal(String(acc.withdrawnCoins ?? 0))
                              }}
                              title="Click to edit withdrawn coins"
                              className="group/wd inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold text-emerald-600 dark:text-emerald-400 tabular-nums-inter text-xs cursor-pointer"
                            >
                              <Wallet className="w-3 h-3 shrink-0" />
                              <span>{formatNumber(acc.withdrawnCoins ?? 0)}</span>
                              <Pencil className="w-3 h-3 text-slate-400 opacity-0 group-hover/wd:opacity-80" />
                            </button>
                          )}

                          {(acc.withdrawnCoins ?? 0) > 0 &&
                            (editingExpiryId === acc.id ? (
                              <input
                                type="date"
                                autoFocus
                                aria-label={`Withdrawn expiry date input for ${acc.name}`}
                                value={editingExpiryVal}
                                onChange={(e) => setEditingExpiryVal(e.target.value)}
                                onBlur={() => {
                                  const next = editingExpiryVal.trim() || null
                                  setEditingExpiryId(null)
                                  if (next !== (acc.withdrawnExpiringDate ?? null)) {
                                    void setAccountWithdrawnExpiry(acc.id, next)
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const next = editingExpiryVal.trim() || null
                                    setEditingExpiryId(null)
                                    if (next !== (acc.withdrawnExpiringDate ?? null)) {
                                      void setAccountWithdrawnExpiry(acc.id, next)
                                    }
                                  }
                                  if (e.key === 'Escape') setEditingExpiryId(null)
                                }}
                                className="h-6 px-1.5 rounded-md border border-[#EE4D2D] bg-white dark:bg-slate-900 text-[11px] tabular-nums-inter focus:outline-none"
                              />
                            ) : (
                              <button
                                type="button"
                                aria-label={`Edit withdrawn expiry date for ${acc.name}`}
                                onClick={() => {
                                  setEditingExpiryId(acc.id)
                                  setEditingExpiryVal(acc.withdrawnExpiringDate?.slice(0, 10) ?? '')
                                }}
                                title="Click to update withdrawn coins expiry date"
                                className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums-inter hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors ${
                                  expWarn
                                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                                    : acc.withdrawnExpiringDate
                                      ? 'text-slate-500 dark:text-slate-400 font-medium'
                                      : 'text-slate-400'
                                }`}
                              >
                                {acc.withdrawnExpiringDate
                                  ? `Exp ${formatShortDate(acc.withdrawnExpiringDate)}`
                                  : '+ Set expiry'}
                              </button>
                            ))}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right tabular-nums-inter">
                      <span
                        className={`inline-flex items-baseline gap-1 px-3 py-1.5 rounded-xl border tabular-nums-inter ${getTotalCoinsBadgeStyle(totalCoins)}`}
                      >
                        <span className="text-base font-black tracking-tight leading-none">
                          {formatNumber(totalCoins)}
                        </span>
                        <span className="text-[10px] font-bold uppercase opacity-75">
                          coins
                        </span>
                      </span>
                    </td>

                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        aria-label={`Toggle monthly coin limit for ${acc.name}`}
                        title={
                          limitReached
                            ? `Reached for ${acc.monthlyCoinLimitMonth ?? getVietnamMonthKey()} — auto-resets next month`
                            : 'Mark if this account hit its monthly coin-earning limit'
                        }
                        onClick={() =>
                          void setAccountMonthlyLimitReached(acc.id, !limitReached)
                        }
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 rounded-lg border bg-transparent text-xs font-semibold cursor-pointer transition-colors ${
                          limitReached
                            ? 'border-rose-500 text-rose-600 hover:bg-rose-50/70 dark:border-rose-400 dark:text-rose-400 dark:hover:bg-rose-950/30'
                            : 'border-slate-300 text-slate-600 hover:border-[#EE4D2D]/70 hover:text-[#EE4D2D] dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Gauge className="w-3.5 h-3.5 shrink-0" />
                        <span>{limitReached ? 'Limit Reached' : 'Not Reached'}</span>
                        <span className="text-[11px] font-medium opacity-70 tabular-nums-inter">
                          · {limitReached ? 'Resets next mo' : getVietnamMonthKey()}
                        </span>
                      </button>
                    </td>

                    <td className="pl-3 pr-4 py-2.5 text-right">
                      {isRowEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Save row edits for ${acc.name}`}
                            title="Save changes (Enter)"
                            onClick={() => void saveRowEdit(acc)}
                            className="px-2.5 py-1 rounded-lg border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            aria-label={`Cancel editing ${acc.name}`}
                            title="Cancel (Esc)"
                            onClick={() => setEditingRowId(null)}
                            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedDrawerAccountId(acc.id)}
                            className="px-2.5 py-1 rounded-lg border border-indigo-600/80 bg-transparent text-indigo-700 hover:bg-indigo-50/70 hover:border-indigo-700 dark:border-indigo-400/75 dark:text-indigo-300 dark:hover:bg-indigo-950/30 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit row for ${acc.name}`}
                            onClick={() => startRowEdit(acc)}
                            title="Edit row inline"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#EE4D2D] hover:bg-orange-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete account "${acc.name}"?`)) {
                                void deleteAccount(acc.id)
                              }
                            }}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}

              {paginatedAccounts.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-400">
                    No accounts match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Pagination */}
        {filteredAccounts.length > 0 && (
          <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#131A2A] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3 flex-wrap tabular-nums-inter">
              <span>
                Showing <strong className="text-slate-800 dark:text-white">{startIdx} - {endIdx}</strong> of{' '}
                <strong className="text-slate-800 dark:text-white">{filteredAccounts.length}</strong> accounts
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
              <span>
                Unwithdrawn:{' '}
                <strong className="text-amber-600 dark:text-amber-400">
                  {formatNumber(filteredTotals.unwithdrawn)}
                </strong>
              </span>
              <span>
                Withdrawn:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {formatNumber(filteredTotals.withdrawn)}
                </strong>
              </span>
              {selectedIds.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFF1EE] text-[#EE4D2D] font-semibold">
                  {selectedIds.length} selected
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span>Rows:</span>
                <AppSelect
                  size="sm"
                  align="end"
                  ariaLabel="Rows per page"
                  className="font-semibold"
                  value={String(pageSize)}
                  onChange={(v) => setPageSize(Number(v) as 20 | 50 | 100)}
                  options={[
                    { value: '20', label: '20 / page' },
                    { value: '50', label: '50 / page' },
                    { value: '100', label: '100 / page' },
                  ]}
                />
              </div>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-semibold tabular-nums-inter text-slate-700 dark:text-slate-200">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {paginatedAccounts.map((acc) => {
          const isChecked = selectedSet.has(acc.id)
          const meta = STATUS_META[acc.status]
          return (
            <div
              key={acc.id}
              className={`card-surface rounded-2xl p-3.5 space-y-2 ${
                isChecked ? 'ring-2 ring-[#EE4D2D]/60 bg-[#FFF8F6] dark:bg-[#EE4D2D]/10' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleSelectOne(acc.id)}
                    className="mt-0.5 text-slate-400 cursor-pointer"
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 text-[#EE4D2D]" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDrawerAccountId(acc.id)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {maskAccountName(acc.name, privacyMode)}{' '}
                      <span className="text-xs font-normal text-slate-400 tabular-nums-inter">
                        {maskPhone(acc.phoneLast4, privacyMode)}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {acc.deviceName || 'Unassigned Phone'}
                      {acc.gmail ? ` · ${maskEmail(acc.gmail, privacyMode)}` : ''}
                    </p>
                  </button>
                </div>

                <span className="inline-flex items-center gap-1 text-base font-extrabold text-slate-900 dark:text-white tabular-nums-inter shrink-0">
                  <Coins className="w-4 h-4 text-amber-500" />
                  {formatNumber((acc.coinBalance || 0) + (acc.withdrawnCoins ?? 0))}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${meta.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums-inter">
                    🎟️ {acc.voucherUsed ? 'Used' : 'Not Used'} · {formatTimeSince(acc.lastVoucherUsedAt)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Mobile toggle monthly limit for ${acc.name}`}
                    onClick={() =>
                      void setAccountMonthlyLimitReached(
                        acc.id,
                        !isMonthlyCoinLimitReached(acc),
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border bg-transparent text-[10px] font-semibold cursor-pointer ${
                      isMonthlyCoinLimitReached(acc)
                        ? 'border-rose-500 text-rose-600 dark:border-rose-400 dark:text-rose-400'
                        : 'border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <Gauge className="w-3 h-3" />
                    {isMonthlyCoinLimitReached(acc) ? 'Limit Reached' : 'Not Reached'}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenAccountModal(acc)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#EE4D2D]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDrawerAccountId(acc.id)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 px-2 py-1"
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Floating Dark Slate Bottom Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[96vw]">
          <div className="relative bg-slate-900 dark:bg-slate-800 text-white rounded-2xl sm:rounded-full px-4 py-2.5 shadow-2xl border border-slate-700/80 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold tabular-nums-inter whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              {selectedIds.length} selected
            </span>
            <span className="hidden sm:inline h-4 w-px bg-slate-700" />

            <button
              type="button"
              onClick={() => void bulkSetAccountVoucherUsed(selectedIds, true)}
              className="px-2.5 py-1.5 rounded-full bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Ticket className="w-3.5 h-3.5 text-emerald-400" />
              Mark Voucher Used
            </button>

            <button
              type="button"
              onClick={() => void bulkSetAccountMonthlyLimit(selectedIds, true)}
              className="px-2.5 py-1.5 rounded-full bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Gauge className="w-3.5 h-3.5 text-rose-400" />
              Mark Monthly Limit
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBulkTagInputOpen((v) => !v)
                  setBulkStatusMenuOpen(false)
                }}
                className="px-2.5 py-1.5 rounded-full bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                Add Tag
              </button>
              {bulkTagInputOpen && (
                <div className="absolute bottom-11 left-0 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-2.5 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 w-60">
                  <input
                    type="text"
                    autoFocus
                    value={bulkTagValue}
                    onChange={(e) => setBulkTagValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleBulkTagApply()
                    }}
                    placeholder="Tag name (e.g. Deal Hunter)"
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleBulkTagApply()}
                    className="px-2.5 h-8 rounded-lg bg-[#EE4D2D] text-white font-semibold text-xs cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBulkStatusMenuOpen((v) => !v)
                  setBulkTagInputOpen(false)
                }}
                className="px-2.5 py-1.5 rounded-full bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 font-medium cursor-pointer whitespace-nowrap"
              >
                Change Status
              </button>
              {bulkStatusMenuOpen && (
                <div className="absolute bottom-11 left-0 bg-white dark:bg-slate-900 text-slate-900 dark:text-white py-1.5 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 w-40">
                  {(['active', 'limited', 'paused', 'banned'] as AccountStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleBulkStatusApply(st)}
                      className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <span className={`w-2 h-2 rounded-full ${STATUS_META[st].dot}`} />
                      {STATUS_META[st].label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleBulkDelete()}
              className="px-2.5 py-1.5 rounded-full bg-rose-600/90 hover:bg-rose-600 font-medium cursor-pointer whitespace-nowrap"
            >
              Delete
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-1 rounded-full text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
