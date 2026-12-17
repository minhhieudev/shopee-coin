import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CheckSquare, Loader2, Search, Square, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { maskAccountName } from '../../lib/calculator'
import { toLocalDatetimeInputValue } from '../../lib/date'
import type { Voucher, VoucherDiscountType, VoucherPreset } from '../../types'
import { AppSelect } from '../common/AppSelect'

interface VoucherModalProps {
  open: boolean
  voucher?: Voucher | null
  preset?: VoucherPreset | null
  initialAccountIds?: string[]
  onClose: () => void
}

export function VoucherModal({
  open,
  voucher,
  preset,
  initialAccountIds,
  onClose,
}: VoucherModalProps) {
  const accounts = useAppStore((s) => s.accounts)
  const voucherPresets = useAppStore((s) => s.voucherPresets)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const createVoucher = useAppStore((s) => s.createVoucher)
  const bulkAssignVoucher = useAppStore((s) => s.bulkAssignVoucher)
  const updateVoucher = useAppStore((s) => s.updateVoucher)
  const createVoucherPreset = useAppStore((s) => s.createVoucherPreset)

  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [discountType, setDiscountType] = useState<VoucherDiscountType>('fixed')
  const [discountValue, setDiscountValue] = useState('20000')
  const [maxDiscount, setMaxDiscount] = useState('')
  const [minOrderValue, setMinOrderValue] = useState('0')
  const [expiresLocal, setExpiresLocal] = useState('')
  const [notes, setNotes] = useState('')
  const [saveAsPreset, setSaveAsPreset] = useState(false)

  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([])
  const [accountSearch, setAccountSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isEditMode = Boolean(voucher)

  useEffect(() => {
    if (!open) return
    setError(null)
    setAccountSearch('')
    setSaveAsPreset(false)

    if (voucher) {
      setTitle(voucher.title)
      setCode(voucher.code ?? '')
      setDiscountType(voucher.discountType)
      setDiscountValue(String(voucher.discountValue))
      setMaxDiscount(voucher.maxDiscount ? String(voucher.maxDiscount) : '')
      setMinOrderValue(String(voucher.minOrderValue))
      setExpiresLocal(toLocalDatetimeInputValue(voucher.expiresAt))
      setNotes(voucher.notes ?? '')
      setSelectedAccountIds([voucher.accountId])
    } else if (preset) {
      setTitle(preset.title)
      setCode('')
      setDiscountType(preset.discountType)
      setDiscountValue(String(preset.discountValue))
      setMaxDiscount(preset.maxDiscount ? String(preset.maxDiscount) : '')
      setMinOrderValue(String(preset.minOrderValue))
      setExpiresLocal('')
      setNotes('')
      setSelectedAccountIds(initialAccountIds?.length ? initialAccountIds : [])
    } else {
      setTitle('')
      setCode('')
      setDiscountType('fixed')
      setDiscountValue('20000')
      setMaxDiscount('')
      setMinOrderValue('0')
      setExpiresLocal('')
      setNotes('')
      setSelectedAccountIds(initialAccountIds?.length ? initialAccountIds : [])
    }
  }, [open, voucher, preset, initialAccountIds])

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase()
    return accounts.filter((a) => {
      if (!q) return true
      return (
        a.name.toLowerCase().includes(q) ||
        (a.deviceName ?? '').toLowerCase().includes(q) ||
        (a.phoneLast4 ?? '').includes(q)
      )
    })
  }, [accounts, accountSearch])

  if (!open) return null

  const applyPreset = (p: VoucherPreset) => {
    setTitle(p.title)
    setDiscountType(p.discountType)
    setDiscountValue(String(p.discountValue))
    setMaxDiscount(p.maxDiscount ? String(p.maxDiscount) : '')
    setMinOrderValue(String(p.minOrderValue))
  }

  const setQuickExpiryHours = (hours: number) => {
    const d = new Date(Date.now() + hours * 3600 * 1000)
    setExpiresLocal(toLocalDatetimeInputValue(d.toISOString()))
  }

  const toggleAccountId = (id: string) => {
    setSelectedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const selectAllActive = () => {
    setSelectedAccountIds(accounts.filter((a) => a.status === 'active').map((a) => a.id))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please enter a voucher title or description.')
      return
    }
    if (!isEditMode && selectedAccountIds.length === 0) {
      setError('Please select at least 1 account to assign this voucher.')
      return
    }

    setSaving(true)
    setError(null)

    const val = Math.max(0, Number.parseInt(discountValue, 10) || 0)
    const maxVal = maxDiscount.trim() ? Math.max(0, Number.parseInt(maxDiscount, 10) || 0) : null
    const minVal = Math.max(0, Number.parseInt(minOrderValue, 10) || 0)
    const expiresAtIso = expiresLocal ? new Date(expiresLocal).toISOString() : null

    const input = {
      title: title.trim(),
      code: code.trim() || null,
      discountType,
      discountValue: val,
      maxDiscount: maxVal,
      minOrderValue: minVal,
      expiresAt: expiresAtIso,
      notes: notes.trim() || null,
    }

    let ok = false
    if (voucher) {
      ok = await updateVoucher(voucher.id, input)
    } else if (selectedAccountIds.length === 1) {
      const res = await createVoucher(selectedAccountIds[0], input)
      ok = Boolean(res)
    } else {
      const count = await bulkAssignVoucher(selectedAccountIds, input)
      ok = count > 0
    }

    if (ok && saveAsPreset && !voucher) {
      await createVoucherPreset({
        title: input.title,
        discountType: input.discountType,
        discountValue: input.discountValue,
        maxDiscount: input.maxDiscount,
        minOrderValue: input.minOrderValue,
      })
    }

    setSaving(false)
    if (ok) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-2xl card-surface rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isEditMode
              ? 'Edit Voucher'
              : selectedAccountIds.length > 1
                ? `Bulk Assign Voucher (${selectedAccountIds.length} accounts)`
                : 'Add / Assign Voucher'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Quick Preset Picker */}
          {!isEditMode && voucherPresets.length > 0 && (
            <div>
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Quick-fill from saved presets:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {voucherPresets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="px-2.5 py-1 rounded-full border border-dashed border-slate-300 dark:border-slate-600 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#EE4D2D] hover:text-[#EE4D2D] transition-colors cursor-pointer"
                  >
                    + {p.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Voucher Title <span className="text-[#EE4D2D]">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 50% off max 30k, 20k off min 0₫"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Discount Type
              </label>
              <AppSelect
                size="lg"
                ariaLabel="Discount Type"
                className="w-full"
                value={discountType}
                onChange={(v) => setDiscountType(v as VoucherDiscountType)}
                options={[
                  { value: 'fixed', label: 'Fixed Amount (₫)' },
                  { value: 'percent', label: 'Percentage (%)' },
                  { value: 'freeship', label: 'Freeship' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {discountType === 'percent' ? 'Discount (%)' : 'Discount Amount (₫)'}
              </label>
              <input
                type="number"
                min={0}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Minimum Order Value (₫)
              </label>
              <input
                type="number"
                min={0}
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Max Discount Cap (₫, optional)
              </label>
              <input
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                placeholder="e.g. 30000"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Promo Code (optional)
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SHOPEE20K"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm uppercase focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Expiry Date
                </label>
                <div className="flex items-center gap-1">
                  {[
                    { label: '+24h', hrs: 24 },
                    { label: '+3d', hrs: 72 },
                    { label: '+7d', hrs: 168 },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setQuickExpiryHours(q.hrs)}
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#EE4D2D] cursor-pointer"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="datetime-local"
                value={expiresLocal}
                onChange={(e) => setExpiresLocal(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
          </div>

          {!isEditMode && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAsPreset}
                onChange={(e) => setSaveAsPreset(e.target.checked)}
                className="rounded border-slate-300 accent-[#EE4D2D]"
              />
              Save as preset for future reuse
            </label>
          )}

          {/* Account Multi-Selector when creating */}
          {!isEditMode && (
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Select Accounts ({selectedAccountIds.length} / {accounts.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllActive}
                    className="text-xs font-semibold text-[#EE4D2D] hover:underline cursor-pointer"
                  >
                    Select All Active
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedAccountIds([])}
                    className="text-xs font-medium text-slate-500 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={accountSearch}
                    onChange={(e) => setAccountSearch(e.target.value)}
                    placeholder="Filter by account name or device..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-[#EE4D2D]"
                  />
                </div>
              </div>

              <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAccounts.map((acc) => {
                  const checked = selectedAccountIds.includes(acc.id)
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => toggleAccountId(acc.id)}
                      className={`w-full px-3.5 py-2 flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#FFF8F6] dark:bg-[#EE4D2D]/10'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#EE4D2D] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                        )}
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {maskAccountName(acc.name, privacyMode)}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                        {acc.deviceName || 'Unassigned Device'}
                      </span>
                    </button>
                  )
                })}
                {filteredAccounts.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-400">No accounts found</p>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 h-10 rounded-xl btn-primary-coral text-sm font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isEditMode ? 'Save Changes' : 'Assign Voucher'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
