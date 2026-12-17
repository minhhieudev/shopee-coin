import { useMemo, useState } from 'react'
import {
  Check,
  Columns2,
  Copy,
  Eye,
  Mail,
  Pencil,
  Plus,
  Search,
  Smartphone,
  Table2,
  Trash2,
  Users,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  formatNumber,
  getAccountMonogram,
  maskAccountName,
  maskEmail,
  maskPhone,
} from '../../lib/calculator'
import { formatShortDate, formatTimeSince, isCoinsExpiringSoon } from '../../lib/date'
import type { PhoneDevice, ShopeeAccount } from '../../types'
import { PhoneModal } from './PhoneModal'

interface PhonesViewProps {
  onOpenAccountModal: (acc?: ShopeeAccount | null, defaultPhoneName?: string) => void
}

const UNASSIGNED_KEY = '__unassigned__'

function getPhoneIllustration(phone: PhoneDevice): string {
  const hay = `${phone.name} ${phone.model ?? ''}`.toLowerCase()
  if (hay.includes('iphone') || hay.includes('ios')) {
    return '/images/phones/iphone.png'
  }
  if (hay.includes('redmi') || hay.includes('xiaomi') || hay.includes('poco')) {
    return '/images/phones/redmi.png'
  }
  return '/images/phones/samsung.png'
}

export function PhonesView({ onOpenAccountModal }: PhonesViewProps) {
  const phones = useAppStore((s) => s.phones)
  const accounts = useAppStore((s) => s.accounts)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const deletePhone = useAppStore((s) => s.deletePhone)
  const setAccountBalance = useAppStore((s) => s.setAccountBalance)
  const setAccountWithdrawnCoins = useAppStore((s) => s.setAccountWithdrawnCoins)
  const setAccountWithdrawnExpiry = useAppStore((s) => s.setAccountWithdrawnExpiry)
  const markAccountVoucherUsed = useAppStore((s) => s.markAccountVoucherUsed)
  const resetAccountVoucherUsed = useAppStore((s) => s.resetAccountVoucherUsed)
  const setSelectedDrawerAccountId = useAppStore((s) => s.setSelectedDrawerAccountId)
  const pushToast = useAppStore((s) => s.pushToast)

  const [viewMode, setViewMode] = useState<'split' | 'table'>('split')
  const [phoneSearch, setPhoneSearch] = useState('')
  const [accountSearch, setAccountSearch] = useState('')
  const [selectedPhoneName, setSelectedPhoneName] = useState<string>(() => phones[0]?.name ?? 'all')
  const [phoneModalOpen, setPhoneModalOpen] = useState(false)
  const [editingPhone, setEditingPhone] = useState<PhoneDevice | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [editingCell, setEditingCell] = useState<{
    id: string
    field: 'unwithdrawn' | 'withdrawn'
  } | null>(null)
  const [editingVal, setEditingVal] = useState('')
  const [editingExpiryId, setEditingExpiryId] = useState<string | null>(null)
  const [editingExpiryVal, setEditingExpiryVal] = useState('')

  const statsByPhone = useMemo(() => {
    const map = new Map<
      string,
      { count: number; unwithdrawn: number; withdrawn: number; gmailCount: number }
    >()
    for (const acc of accounts) {
      const key = acc.deviceName?.trim() || UNASSIGNED_KEY
      const cur = map.get(key) ?? { count: 0, unwithdrawn: 0, withdrawn: 0, gmailCount: 0 }
      cur.count += 1
      cur.unwithdrawn += Math.max(0, acc.coinBalance || 0)
      cur.withdrawn += Math.max(0, acc.withdrawnCoins || 0)
      if (acc.gmail?.trim()) cur.gmailCount += 1
      map.set(key, cur)
    }
    return map
  }, [accounts])

  const unassignedStats = statsByPhone.get(UNASSIGNED_KEY)

  const visiblePhones = useMemo(() => {
    const q = phoneSearch.trim().toLowerCase()
    return phones.filter((p) => {
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.model ?? '').toLowerCase().includes(q) ||
        (p.simInfo ?? '').toLowerCase().includes(q)
      )
    })
  }, [phones, phoneSearch])

  const tableTotals = useMemo(() => {
    let accCount = 0
    let unwithdrawn = 0
    let withdrawn = 0
    for (const p of visiblePhones) {
      const st = statsByPhone.get(p.name)
      if (st) {
        accCount += st.count
        unwithdrawn += st.unwithdrawn
        withdrawn += st.withdrawn
      }
    }
    return { accCount, unwithdrawn, withdrawn }
  }, [visiblePhones, statsByPhone])

  // Ensure selectedPhoneName points to an existing phone or 'all' / UNASSIGNED_KEY
  const activeSelection = useMemo(() => {
    if (selectedPhoneName === 'all') return 'all'
    if (selectedPhoneName === UNASSIGNED_KEY && unassignedStats && unassignedStats.count > 0) {
      return UNASSIGNED_KEY
    }
    const found = phones.find((p) => p.name === selectedPhoneName)
    if (found) return found.name
    return phones[0]?.name ?? 'all'
  }, [selectedPhoneName, phones, unassignedStats])

  const selectedPhoneObj = useMemo(
    () => phones.find((p) => p.name === activeSelection) ?? null,
    [phones, activeSelection],
  )

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase()
    return accounts.filter((acc) => {
      if (activeSelection === UNASSIGNED_KEY) {
        if (acc.deviceName?.trim()) return false
      } else if (activeSelection !== 'all') {
        if ((acc.deviceName?.trim() || '') !== activeSelection) return false
      }

      if (!q) return true
      return (
        acc.name.toLowerCase().includes(q) ||
        (acc.gmail ?? '').toLowerCase().includes(q) ||
        (acc.username ?? '').toLowerCase().includes(q) ||
        (acc.phoneLast4 ?? '').includes(q) ||
        (acc.deviceName ?? '').toLowerCase().includes(q)
      )
    })
  }, [accounts, activeSelection, accountSearch])

  const filteredTotals = useMemo(() => {
    let unwithdrawn = 0
    let withdrawn = 0
    for (const acc of filteredAccounts) {
      unwithdrawn += Math.max(0, acc.coinBalance || 0)
      withdrawn += Math.max(0, acc.withdrawnCoins || 0)
    }
    return { unwithdrawn, withdrawn }
  }, [filteredAccounts])

  const commitInlineEdit = async () => {
    if (!editingCell) return
    const val = Number.parseInt(editingVal.replace(/[^\d]/g, ''), 10)
    const target = editingCell
    setEditingCell(null)
    if (Number.isNaN(val)) return
    if (target.field === 'unwithdrawn') {
      await setAccountBalance(target.id, val)
    } else {
      await setAccountWithdrawnCoins(target.id, val)
    }
  }

  const handleCopyGmail = async (accId: string, gmail: string) => {
    try {
      await navigator.clipboard.writeText(gmail)
      setCopiedId(accId)
      pushToast('info', `Copied ${gmail}`)
      setTimeout(() => setCopiedId((prev) => (prev === accId ? null : prev)), 1500)
    } catch {
      pushToast('error', 'Clipboard access denied.')
    }
  }

  const handleDeletePhone = async (phone: PhoneDevice) => {
    const ok = await deletePhone(phone.id)
    if (ok && activeSelection === phone.name) {
      const nextPhone = phones.find((p) => p.id !== phone.id)
      setSelectedPhoneName(nextPhone ? nextPhone.name : 'all')
    }
  }

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-3">
      {viewMode === 'table' ? (
        <section className="flex-1 min-h-0 card-surface rounded-2xl flex flex-col overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Phone Inventory
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums-inter">
                {visiblePhones.length} / {phones.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={phoneSearch}
                  onChange={(e) => setPhoneSearch(e.target.value)}
                  placeholder="Search phone, model, SIM..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
                />
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 gap-0.5">
                <button
                  type="button"
                  aria-label="Split view"
                  onClick={() => setViewMode('split')}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Split</span>
                </button>
                <button
                  type="button"
                  aria-label="Table view"
                  onClick={() => setViewMode('table')}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>Table</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingPhone(null)
                  setPhoneModalOpen(true)
                }}
                className="btn-primary-coral h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Phone
              </button>
            </div>
          </div>

          {visiblePhones.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No phones match your filter.
              </p>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2 w-[24%]">Phone</th>
                    <th className="py-2.5 px-2 w-[22%]">Model / SIM</th>
                    <th className="py-2.5 px-2 text-center w-[11%]">Accounts</th>
                    <th className="py-2.5 px-2 text-right w-[14%]">Unwithdrawn</th>
                    <th className="py-2.5 px-2 text-right w-[14%]">Withdrawn</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-[15%]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                  {visiblePhones.map((phone) => {
                    const st = statsByPhone.get(phone.name) ?? {
                      count: 0,
                      unwithdrawn: 0,
                      withdrawn: 0,
                      gmailCount: 0,
                    }

                    return (
                      <tr
                        key={phone.id}
                        className="hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 pl-4 pr-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPhoneName(phone.name)
                              setViewMode('split')
                            }}
                            className="flex items-center gap-2.5 text-left group cursor-pointer"
                          >
                            <span className="w-10 h-10 flex items-center justify-center shrink-0">
                              <img
                                src={getPhoneIllustration(phone)}
                                alt={phone.name}
                                className="w-full h-full object-contain dark:rounded-lg mix-blend-multiply dark:mix-blend-normal"
                              />
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white group-hover:text-[#EE4D2D] truncate max-w-[180px]">
                              {phone.name}
                            </span>
                          </button>
                        </td>

                        <td className="py-2.5 px-2 text-xs text-slate-500 dark:text-slate-400">
                          <div className="truncate max-w-[220px]">
                            {[phone.model, privacyMode ? null : phone.simInfo].filter(Boolean).join(' · ') || '—'}
                          </div>
                          {phone.notes && (
                            <div className="text-[11px] text-slate-400 truncate max-w-[220px]">
                              {phone.notes}
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-2 text-center whitespace-nowrap tabular-nums-inter">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                            {st.count}
                          </span>
                        </td>

                        <td className="py-2.5 px-2 text-right font-bold text-[#EE4D2D] dark:text-[#FF8566] whitespace-nowrap tabular-nums-inter">
                          {formatNumber(st.unwithdrawn)}
                        </td>

                        <td className="py-2.5 px-2 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums-inter">
                          {formatNumber(st.withdrawn)}
                        </td>

                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPhoneName(phone.name)
                                setViewMode('split')
                              }}
                              className="h-7 px-2.5 rounded-lg border border-indigo-600/80 bg-transparent text-indigo-700 hover:bg-indigo-50/70 hover:border-indigo-700 dark:border-indigo-400/75 dark:text-indigo-300 dark:hover:bg-indigo-950/30 text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              Accounts
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenAccountModal(null, phone.name)}
                              title={`Add account to ${phone.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-950/40 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPhone(phone)
                                setPhoneModalOpen(true)
                              }}
                              title={`Edit ${phone.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#EE4D2D] hover:bg-orange-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeletePhone(phone)}
                              title={`Delete ${phone.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums-inter">
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{visiblePhones.length}</strong>{' '}
              phones ·{' '}
              <strong className="text-slate-800 dark:text-slate-200">{tableTotals.accCount}</strong>{' '}
              stored accounts
            </span>
            <div className="flex items-center gap-4">
              <span>
                Unwithdrawn:{' '}
                <strong className="text-[#EE4D2D] dark:text-[#FF8566]">
                  {formatNumber(tableTotals.unwithdrawn)}
                </strong>
              </span>
              <span>
                Withdrawn:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {formatNumber(tableTotals.withdrawn)}
                </strong>
              </span>
            </div>
          </div>
        </section>
      ) : (
      <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left Pane: Phone List */}
        <div className="lg:col-span-4 card-surface rounded-2xl flex flex-col min-h-[280px] lg:min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Phones</h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums-inter">
                  {phones.length}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 gap-0.5">
                  <button
                    type="button"
                    aria-label="Split view"
                    title="Split view"
                    onClick={() => setViewMode('split')}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>Split</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Table view"
                    title="Table view"
                    onClick={() => setViewMode('table')}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Table2 className="w-3 h-3" />
                    <span>Table</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingPhone(null)
                    setPhoneModalOpen(true)
                  }}
                  className="btn-primary-coral h-8 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Phone
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phoneSearch}
                onChange={(e) => setPhoneSearch(e.target.value)}
                placeholder="Filter phones, model, SIM..."
                className="w-full h-8.5 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
            <button
              type="button"
              onClick={() => setSelectedPhoneName('all')}
              className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                activeSelection === 'all'
                  ? 'bg-gradient-to-r from-[#FFF5F2] to-white dark:from-[#EE4D2D]/15 dark:to-slate-900 border-[#EE4D2D]/50 shadow-xs ring-1 ring-[#EE4D2D]/15'
                  : 'bg-white dark:bg-slate-900/60 border-slate-200/75 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl border bg-slate-100 border-slate-200/90 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Users className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold truncate ${
                      activeSelection === 'all'
                        ? 'text-[#EE4D2D] dark:text-[#FF8566]'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    All Phones
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">Combined inventory</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums-inter shrink-0">
                {accounts.length} accs
              </span>
            </button>

            {visiblePhones.map((phone) => {
              const st = statsByPhone.get(phone.name) ?? {
                count: 0,
                unwithdrawn: 0,
                withdrawn: 0,
                gmailCount: 0,
              }
              const isSelected = activeSelection === phone.name
              return (
                <div
                  key={phone.id}
                  onClick={() => setSelectedPhoneName(phone.name)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedPhoneName(phone.name)
                    }
                  }}
                  className={`group w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#FFF5F2] to-white dark:from-[#EE4D2D]/15 dark:to-slate-900 border-[#EE4D2D]/50 shadow-xs ring-1 ring-[#EE4D2D]/15'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200/75 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="relative w-11 h-11 flex items-center justify-center shrink-0">
                      <img
                        src={getPhoneIllustration(phone)}
                        alt={phone.name}
                        className="w-full h-full object-contain dark:rounded-lg mix-blend-multiply dark:mix-blend-normal"
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-xs font-bold truncate ${
                            isSelected
                              ? 'text-[#EE4D2D] dark:text-[#FF8566]'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {phone.name}
                        </span>
                        {(phone.model || phone.simInfo) && (
                          <span className="text-[10px] text-slate-400 truncate">
                            · {[phone.model, privacyMode ? null : phone.simInfo].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums-inter truncate">
                        <span className="text-[#EE4D2D] dark:text-[#FF8566] font-semibold">
                          {formatNumber(st.unwithdrawn)} unwithdrawn
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          {formatNumber(st.withdrawn)} withdrawn
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingPhone(phone)
                        setPhoneModalOpen(true)
                      }}
                      title="Edit phone"
                      aria-label={`Edit ${phone.name}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white dark:hover:bg-slate-700 transition-opacity cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleDeletePhone(phone)
                      }}
                      title="Delete phone"
                      aria-label={`Delete ${phone.name}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700 tabular-nums-inter">
                      {st.count}
                    </span>
                  </div>
                </div>
              )
            })}

            {unassignedStats && unassignedStats.count > 0 && (
              <button
                type="button"
                onClick={() => setSelectedPhoneName(UNASSIGNED_KEY)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                  activeSelection === UNASSIGNED_KEY
                    ? 'bg-gradient-to-r from-[#FFF5F2] to-white dark:from-[#EE4D2D]/15 dark:to-slate-900 border-[#EE4D2D]/50 shadow-xs ring-1 ring-[#EE4D2D]/15'
                    : 'bg-white dark:bg-slate-900/60 border-slate-200/75 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl border bg-amber-50 border-amber-200/80 text-amber-600 dark:bg-amber-950/50 dark:border-amber-800/60 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Smartphone className="w-4.5 h-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      Unassigned Phone
                    </p>
                    <p className="text-[11px] text-[#EE4D2D] dark:text-[#FF8566] font-semibold mt-0.5 tabular-nums-inter">
                      {formatNumber(unassignedStats.unwithdrawn)} unwithdrawn
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums-inter shrink-0">
                  {unassignedStats.count}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right Pane: Stored Shopee Accounts (Gmail) on Selected Phone */}
        <div className="lg:col-span-8 card-surface rounded-2xl flex flex-col min-h-[360px] lg:min-h-0 overflow-hidden">
          {/* Fixed Header */}
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {selectedPhoneObj && (
                <span className="w-11 h-11 flex items-center justify-center shrink-0">
                  <img
                    src={getPhoneIllustration(selectedPhoneObj)}
                    alt={selectedPhoneObj.name}
                    className="w-full h-full object-contain dark:rounded-lg mix-blend-multiply dark:mix-blend-normal"
                  />
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    {activeSelection === 'all'
                      ? 'All Stored Shopee Accounts'
                      : activeSelection === UNASSIGNED_KEY
                        ? 'Unassigned Accounts'
                        : activeSelection}
                  </h2>
                </div>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {selectedPhoneObj
                    ? [selectedPhoneObj.model, privacyMode ? null : selectedPhoneObj.simInfo, selectedPhoneObj.notes]
                        .filter(Boolean)
                        .join(' · ') || 'Shopee accounts & Gmail credentials stored on this device'
                    : 'Showing Shopee accounts and Gmail addresses across all devices'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  placeholder="Search account, Gmail, phone..."
                  className="w-full h-8.5 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  onOpenAccountModal(
                    null,
                    activeSelection !== 'all' && activeSelection !== UNASSIGNED_KEY
                      ? activeSelection
                      : undefined,
                  )
                }
                className="btn-primary-coral h-8.5 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Account</span>
              </button>
            </div>
          </div>

          {/* Scrollable Table Body Only */}
          {filteredAccounts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <Mail className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No Shopee accounts found on this phone
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Add a Shopee account and its linked Gmail to track coins stored on this device.
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenAccountModal(
                    null,
                    activeSelection !== 'all' && activeSelection !== UNASSIGNED_KEY
                      ? activeSelection
                      : undefined,
                  )
                }
                className="mt-4 btn-primary-coral h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Account to This Phone
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2 w-[38%]">Account &amp; Gmail</th>
                    <th className="py-2.5 px-2 w-[20%]">Voucher</th>
                    <th className="py-2.5 px-2 text-right w-[15%]">Unwithdrawn</th>
                    <th className="py-2.5 px-2 text-right w-[16%]">Withdrawn</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-[11%]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredAccounts.map((acc) => {
                    const mono = getAccountMonogram(acc.name)
                    const isEditingUn =
                      editingCell?.id === acc.id && editingCell.field === 'unwithdrawn'
                    const isEditingWd =
                      editingCell?.id === acc.id && editingCell.field === 'withdrawn'

                    return (
                      <tr
                        key={acc.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 pl-4 pr-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl text-[11px] font-bold flex items-center justify-center shrink-0 ${mono.colorClass}`}
                            >
                              {mono.text}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedDrawerAccountId(acc.id)}
                                  className="text-xs font-semibold text-slate-900 dark:text-white hover:text-[#EE4D2D] truncate cursor-pointer"
                                >
                                  {maskAccountName(acc.name, privacyMode)}
                                </button>
                                {acc.phoneLast4 && (
                                  <span className="text-[10px] text-slate-400 tabular-nums-inter shrink-0">
                                    {maskPhone(acc.phoneLast4, privacyMode)}
                                  </span>
                                )}
                                {activeSelection === 'all' && acc.deviceName && (
                                  <span className="hidden xl:inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                    {acc.deviceName}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                {acc.gmail ? (
                                  <>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                      {maskEmail(acc.gmail, privacyMode)}
                                    </span>
                                    {!privacyMode && (
                                      <button
                                        type="button"
                                        onClick={() => void handleCopyGmail(acc.id, acc.gmail!)}
                                        title="Copy Gmail"
                                        className="p-0.5 rounded text-slate-400 hover:text-[#EE4D2D] cursor-pointer shrink-0"
                                      >
                                        {copiedId === acc.id ? (
                                          <Check className="w-3 h-3 text-emerald-500" />
                                        ) : (
                                          <Copy className="w-3 h-3" />
                                        )}
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic">No Gmail set</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              acc.voucherUsed
                                ? void resetAccountVoucherUsed(acc.id)
                                : void markAccountVoucherUsed(acc.id)
                            }
                            title={acc.voucherUsed ? 'Click to unmark voucher' : 'Click to mark voucher used'}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                              acc.voucherUsed
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 hover:bg-[#FFF1EE] hover:text-[#EE4D2D] dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <span>{acc.voucherUsed ? 'Used' : 'Not Used'}</span>
                            {acc.lastVoucherUsedAt && (
                              <span className="opacity-75 tabular-nums-inter">
                                · {formatTimeSince(acc.lastVoucherUsedAt)}
                              </span>
                            )}
                          </button>
                        </td>

                        <td className="py-2.5 px-2 text-right whitespace-nowrap tabular-nums-inter">
                          {isEditingUn ? (
                            <input
                              type="number"
                              min={0}
                              autoFocus
                              value={editingVal}
                              onChange={(e) => setEditingVal(e.target.value)}
                              onBlur={() => void commitInlineEdit()}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void commitInlineEdit()
                                if (e.key === 'Escape') setEditingCell(null)
                              }}
                              className="w-24 h-7 px-2 text-right text-xs font-semibold rounded-lg border border-[#EE4D2D] bg-white dark:bg-slate-900 focus:outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCell({ id: acc.id, field: 'unwithdrawn' })
                                setEditingVal(String(acc.coinBalance))
                              }}
                              title="Click to edit unwithdrawn coins"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold text-[#EE4D2D] dark:text-[#FF8566] hover:bg-[#FFF1EE] dark:hover:bg-[#EE4D2D]/15 cursor-pointer"
                            >
                              {formatNumber(acc.coinBalance)}
                            </button>
                          )}
                        </td>

                        <td className="py-2.5 px-2 text-right whitespace-nowrap tabular-nums-inter">
                          <div className="flex flex-col items-end gap-0.5">
                            {isEditingWd ? (
                              <input
                                type="number"
                                min={0}
                                autoFocus
                                value={editingVal}
                                onChange={(e) => setEditingVal(e.target.value)}
                                onBlur={() => void commitInlineEdit()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') void commitInlineEdit()
                                  if (e.key === 'Escape') setEditingCell(null)
                                }}
                                className="w-24 h-7 px-2 text-right text-xs font-semibold rounded-lg border border-emerald-500 bg-white dark:bg-slate-900 focus:outline-none"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCell({ id: acc.id, field: 'withdrawn' })
                                  setEditingVal(String(acc.withdrawnCoins ?? 0))
                                }}
                                title="Click to edit withdrawn coins"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                              >
                                {formatNumber(acc.withdrawnCoins ?? 0)}
                              </button>
                            )}

                            {(acc.withdrawnCoins ?? 0) > 0 &&
                              (editingExpiryId === acc.id ? (
                                <input
                                  type="date"
                                  autoFocus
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
                                  className="h-6 px-1.5 rounded-md border border-[#EE4D2D] bg-white dark:bg-slate-900 text-[10px] tabular-nums-inter focus:outline-none"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingExpiryId(acc.id)
                                    setEditingExpiryVal(acc.withdrawnExpiringDate?.slice(0, 10) ?? '')
                                  }}
                                  title="Click to set withdrawn coins expiry date"
                                  className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                                    isCoinsExpiringSoon(acc)
                                      ? 'text-rose-600 dark:text-rose-400 font-bold'
                                      : 'text-slate-400 hover:text-slate-700'
                                  }`}
                                >
                                  {acc.withdrawnExpiringDate
                                    ? `Exp ${formatShortDate(acc.withdrawnExpiringDate)}`
                                    : '+ Expiry'}
                                </button>
                              ))}
                          </div>
                        </td>

                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedDrawerAccountId(acc.id)}
                              title="Account details"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenAccountModal(acc)}
                              title="Edit account"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pinned Summary Footer */}
          <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{filteredAccounts.length}</strong>{' '}
              accounts
            </span>
            <div className="flex items-center gap-4 tabular-nums-inter">
              <span>
                Unwithdrawn:{' '}
                <strong className="text-[#EE4D2D] dark:text-[#FF8566]">
                  {formatNumber(filteredTotals.unwithdrawn)}
                </strong>
              </span>
              <span>
                Withdrawn:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {formatNumber(filteredTotals.withdrawn)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>
      )}

      <PhoneModal
        open={phoneModalOpen}
        phone={editingPhone}
        onClose={() => {
          setPhoneModalOpen(false)
          setEditingPhone(null)
        }}
        onSaved={(name) => setSelectedPhoneName(name)}
      />
    </div>
  )
}
