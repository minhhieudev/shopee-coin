import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Check,
  Database,
  Download,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Ticket,
  Trash2,
  Upload,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { formatCompactK, formatVnd } from '../../lib/calculator'
import { formatDateTime } from '../../lib/date'
import type { VoucherDiscountType } from '../../types'
import { AppSelect } from '../common/AppSelect'
import { ToggleSwitch } from '../common/ToggleSwitch'

export function SettingsView() {
  const user = useAppStore((s) => s.user)
  const isDemoMode = useAppStore((s) => s.isDemoMode)
  const isLocalAdmin = useAppStore((s) => s.isLocalAdmin)
  const resetDemoData = useAppStore((s) => s.resetDemoData)
  const accounts = useAppStore((s) => s.accounts)
  const vouchers = useAppStore((s) => s.vouchers)
  const taskTypes = useAppStore((s) => s.taskTypes)
  const voucherPresets = useAppStore((s) => s.voucherPresets)
  const lastSyncedAt = useAppStore((s) => s.lastSyncedAt)
  const isSyncing = useAppStore((s) => s.isSyncing)

  const updateTaskType = useAppStore((s) => s.updateTaskType)
  const createTaskType = useAppStore((s) => s.createTaskType)
  const deleteTaskType = useAppStore((s) => s.deleteTaskType)
  const createVoucherPreset = useAppStore((s) => s.createVoucherPreset)
  const deleteVoucherPreset = useAppStore((s) => s.deleteVoucherPreset)
  const exportBackupJson = useAppStore((s) => s.exportBackupJson)
  const importBackupJson = useAppStore((s) => s.importBackupJson)
  const fetchAllData = useAppStore((s) => s.fetchAllData)
  const signOut = useAppStore((s) => s.signOut)
  const pushToast = useAppStore((s) => s.pushToast)

  const [taskDrafts, setTaskDrafts] = useState<Record<string, { label: string; defaultCoins: string }>>({})
  const [newTaskLabel, setNewTaskLabel] = useState('')
  const [newTaskCoins, setNewTaskCoins] = useState('100')

  const [presetTitle, setPresetTitle] = useState('')
  const [presetType, setPresetType] = useState<VoucherDiscountType>('fixed')
  const [presetValue, setPresetValue] = useState('20000')
  const [presetMax, setPresetMax] = useState('')
  const [presetMin, setPresetMin] = useState('0')

  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSaveTaskDraft = async (id: string, fallbackLabel: string, fallbackCoins: number) => {
    const draft = taskDrafts[id]
    const label = draft?.label ?? fallbackLabel
    const coins = Number.parseInt(draft?.defaultCoins ?? String(fallbackCoins), 10)
    await updateTaskType(id, {
      label: label.trim() || fallbackLabel,
      defaultCoins: Number.isNaN(coins) ? fallbackCoins : Math.max(0, coins),
    })
  }

  const handleAddTaskType = async (e: FormEvent) => {
    e.preventDefault()
    if (!newTaskLabel.trim()) return
    const key = `custom_${Date.now().toString(36)}`
    await createTaskType({
      key,
      label: newTaskLabel.trim(),
      defaultCoins: Math.max(0, Number.parseInt(newTaskCoins, 10) || 100),
      maxDailyTurns: 1,
      isActive: true,
    })
    setNewTaskLabel('')
    setNewTaskCoins('100')
  }

  const handleAddPreset = async (e: FormEvent) => {
    e.preventDefault()
    if (!presetTitle.trim()) return
    await createVoucherPreset({
      title: presetTitle.trim(),
      discountType: presetType,
      discountValue: Math.max(0, Number.parseInt(presetValue, 10) || 0),
      maxDiscount: presetMax.trim() ? Math.max(0, Number.parseInt(presetMax, 10) || 0) : null,
      minOrderValue: Math.max(0, Number.parseInt(presetMin, 10) || 0),
    })
    setPresetTitle('')
    setPresetMax('')
  }

  const handleExportJson = () => {
    const payload = exportBackupJson()
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shopee-coin-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    pushToast('success', 'Downloaded JSON backup file.')
  }

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    try {
      const text = await file.text()
      await importBackupJson(text)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid backup file.'
      pushToast('error', msg)
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-3.5 max-w-5xl lg:h-full lg:overflow-y-auto lg:pr-1">
      {/* 1. Daily Coin Sources */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 flex items-center justify-center shrink-0">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Daily Coin Sources
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize labels, default coin rewards, or toggle daily tasks on/off.
            </p>
          </div>
        </div>

        <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/90 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2.5 w-20">Active</th>
                <th className="px-3 py-2.5">Source Label</th>
                <th className="px-3 py-2.5 w-36 text-right">Default Coins</th>
                <th className="px-4 py-2.5 w-36 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {taskTypes.map((t) => {
                const draft = taskDrafts[t.id]
                const labelVal = draft?.label ?? t.label
                const coinsVal = draft?.defaultCoins ?? String(t.defaultCoins)
                const isCore = t.key === 'checkin' || t.key === 'live' || t.key === 'video'

                return (
                  <tr key={t.id} className="bg-white dark:bg-slate-900/60 hover:bg-[#FAFAF9] dark:hover:bg-slate-800/30">
                    <td className="px-4 py-2.5">
                      <ToggleSwitch
                        checked={t.isActive}
                        onChange={(next) => void updateTaskType(t.id, { isActive: next })}
                        label={`Toggle ${t.label}`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={labelVal}
                        onChange={(e) =>
                          setTaskDrafts((prev) => ({
                            ...prev,
                            [t.id]: { label: e.target.value, defaultCoins: coinsVal },
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-[#EE4D2D]"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={coinsVal}
                        onChange={(e) =>
                          setTaskDrafts((prev) => ({
                            ...prev,
                            [t.id]: { label: labelVal, defaultCoins: e.target.value },
                          }))
                        }
                        className="w-24 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-right text-amber-600 tabular-nums-inter focus:outline-none focus:border-[#EE4D2D] ml-auto block"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleSaveTaskDraft(t.id, t.label, t.defaultCoins)}
                          className="px-3 h-9 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                        {!isCore && (
                          <button
                            type="button"
                            onClick={() => void deleteTaskType(t.id)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete custom source"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <form onSubmit={handleAddTaskType} className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="text"
            value={newTaskLabel}
            onChange={(e) => setNewTaskLabel(e.target.value)}
            placeholder="Add new source (e.g. Shopee Games, Coin Shake)..."
            className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
          />
          <input
            type="number"
            min={0}
            value={newTaskCoins}
            onChange={(e) => setNewTaskCoins(e.target.value)}
            placeholder="Coins"
            className="w-24 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
          />
          <button
            type="submit"
            className="px-3.5 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#EE4D2D] inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Source
          </button>
        </form>
      </section>

      {/* 2. Voucher Presets Management */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Ticket className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Voucher Presets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Save common Shopee voucher templates to bulk-assign to multiple accounts in one click.
            </p>
          </div>
        </div>

        <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/90 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Preset Title</th>
                <th className="px-3 py-2.5">Discount</th>
                <th className="px-3 py-2.5 text-right">Min Order</th>
                <th className="px-4 py-2.5 w-20 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
              {voucherPresets.map((p) => (
                <tr key={p.id} className="bg-white dark:bg-slate-900/60 hover:bg-[#FAFAF9] dark:hover:bg-slate-800/30">
                  <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                    {p.title}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-[#EE4D2D] dark:text-[#FF7A52] tabular-nums-inter">
                    {p.discountType === 'percent'
                      ? `${p.discountValue}%${p.maxDiscount ? ` (max ${formatCompactK(p.maxDiscount)})` : ''}`
                      : p.discountType === 'freeship'
                        ? p.discountValue > 0
                          ? `Freeship ${formatCompactK(p.discountValue)}`
                          : 'Freeship'
                        : formatCompactK(p.discountValue)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs text-slate-600 dark:text-slate-300 tabular-nums-inter">
                    {formatVnd(p.minOrderValue)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteVoucherPreset(p.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Delete preset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={handleAddPreset} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
          <input
            type="text"
            value={presetTitle}
            onChange={(e) => setPresetTitle(e.target.value)}
            placeholder="Preset title (e.g. 30k off min 99k)"
            className="sm:col-span-4 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
          />
          <AppSelect
            size="md"
            ariaLabel="Preset discount type"
            className="sm:col-span-2 !h-9 !rounded-xl w-full"
            value={presetType}
            onChange={(v) => setPresetType(v as VoucherDiscountType)}
            options={[
              { value: 'fixed', label: 'Fixed ₫' },
              { value: 'percent', label: '%' },
              { value: 'freeship', label: 'Freeship' },
            ]}
          />
          <input
            type="number"
            min={0}
            value={presetValue}
            onChange={(e) => setPresetValue(e.target.value)}
            placeholder="Value"
            className="sm:col-span-2 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums-inter"
          />
          <input
            type="number"
            min={0}
            value={presetMin}
            onChange={(e) => setPresetMin(e.target.value)}
            placeholder="Min spend"
            className="sm:col-span-2 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums-inter"
          />
          <button
            type="submit"
            className="sm:col-span-2 btn-primary-coral h-9 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Save Preset
          </button>
        </form>
      </section>

      {/* 3. JSON Backup & Restore */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                JSON Backup &amp; Restore
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums-inter">
                Currently tracking <strong>{accounts.length}</strong> accounts ·{' '}
                <strong>{vouchers.length}</strong> vouchers · <strong>{voucherPresets.length}</strong> presets.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-4 h-10 rounded-xl border border-indigo-600/80 bg-transparent text-xs sm:text-sm font-semibold text-indigo-700 hover:bg-indigo-50/70 hover:border-indigo-700 dark:border-indigo-400/75 dark:text-indigo-300 dark:hover:bg-indigo-950/30 inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Download Backup (.json)
          </button>

          <label className="px-4 h-10 rounded-xl border border-sky-600/80 bg-transparent text-xs sm:text-sm font-semibold text-sky-700 hover:bg-sky-50/70 hover:border-sky-700 dark:border-sky-400/75 dark:text-sky-300 dark:hover:bg-sky-950/30 inline-flex items-center gap-2 transition-colors cursor-pointer">
            {importing ? (
              <Loader2 className="w-4 h-4 animate-spin text-sky-600 dark:text-sky-400" />
            ) : (
              <Upload className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            )}
            <span>{importing ? 'Restoring...' : 'Restore from JSON'}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
              disabled={importing}
            />
          </label>

          {isDemoMode && !isLocalAdmin && (
            <button
              type="button"
              onClick={resetDemoData}
              className="px-4 h-10 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          )}
        </div>
      </section>

      {/* 4. Account & Sync Info */}
      <section className="card-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.email}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums-inter">
              {isLocalAdmin
                ? 'Signed in (Local storage)'
                : isDemoMode
                  ? 'Running in Demo Mode'
                  : `Last synced: ${lastSyncedAt ? formatDateTime(lastSyncedAt) : 'Just now'} · Encrypted cloud sync`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchAllData(false)}
            disabled={isSyncing}
            className="px-3.5 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            Sync Now
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="px-3.5 h-9 rounded-xl border border-rose-600/80 bg-transparent text-rose-700 hover:bg-rose-50/70 hover:border-rose-700 dark:border-rose-400/75 dark:text-rose-300 dark:hover:bg-rose-950/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isDemoMode && !isLocalAdmin ? 'Exit Demo' : 'Sign Out'}
          </button>
        </div>
      </section>
    </div>
  )
}
