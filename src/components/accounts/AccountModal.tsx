import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Smartphone, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import type { ShopeeAccount } from '../../types'
import { AppSelect, getPhoneThumb } from '../common/AppSelect'

interface AccountModalProps {
  open: boolean
  account?: ShopeeAccount | null
  defaultDeviceName?: string | null
  onClose: () => void
}

export function AccountModal({ open, account, defaultDeviceName, onClose }: AccountModalProps) {
  const phones = useAppStore((s) => s.phones)
  const accounts = useAppStore((s) => s.accounts)
  const createAccount = useAppStore((s) => s.createAccount)
  const updateAccount = useAppStore((s) => s.updateAccount)

  const [gmail, setGmail] = useState('')
  const [deviceName, setDeviceName] = useState('')
  const [coinBalance, setCoinBalance] = useState('0')
  const [withdrawnCoins, setWithdrawnCoins] = useState('0')
  const [withdrawnExpiringDate, setWithdrawnExpiringDate] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const knownDevices = Array.from(
    new Set([
      ...phones.map((p) => p.name.trim()),
      ...accounts.map((a) => a.deviceName?.trim() || '').filter(Boolean),
      ...(defaultDeviceName ? [defaultDeviceName.trim()] : []),
    ]),
  ).filter(Boolean)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (account) {
      setGmail(account.gmail ?? '')
      setDeviceName(account.deviceName ?? '')
      setCoinBalance(String(account.coinBalance))
      setWithdrawnCoins(String(account.withdrawnCoins ?? 0))
      setWithdrawnExpiringDate(
        account.withdrawnExpiringDate ? account.withdrawnExpiringDate.slice(0, 10) : '',
      )
      setNotes(account.notes ?? '')
    } else {
      setGmail('')
      setDeviceName(defaultDeviceName ?? '')
      setCoinBalance('0')
      setWithdrawnCoins('0')
      setWithdrawnExpiringDate('')
      setNotes('')
    }
  }, [open, account, defaultDeviceName])

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanGmail = gmail.trim()
    if (!cleanGmail) {
      setError('Please enter a Gmail address.')
      return
    }

    setSaving(true)
    setError(null)

    const parsedBalance = Math.max(0, Number.parseInt(coinBalance, 10) || 0)
    const parsedWithdrawn = Math.max(0, Number.parseInt(withdrawnCoins, 10) || 0)
    const cleanWithdrawnExpiry =
      parsedWithdrawn > 0 && withdrawnExpiringDate ? withdrawnExpiringDate : null
    const gmailPrefix = cleanGmail.split('@')[0] || cleanGmail

    let ok = false
    if (account) {
      const prevPrefix = account.gmail?.split('@')[0]
      const derivedName =
        account.name && account.name !== prevPrefix ? account.name : gmailPrefix

      ok = await updateAccount(account.id, {
        name: derivedName,
        gmail: cleanGmail,
        username: account.username ?? null,
        phoneLast4: account.phoneLast4 ?? null,
        deviceName: deviceName || null,
        tags: account.tags,
        status: account.status,
        coinBalance: parsedBalance,
        withdrawnCoins: parsedWithdrawn,
        withdrawnExpiringDate: cleanWithdrawnExpiry,
        notes: notes.trim() || null,
      })
    } else {
      const created = await createAccount({
        name: gmailPrefix,
        gmail: cleanGmail,
        username: null,
        phoneLast4: null,
        deviceName: deviceName || null,
        tags: [],
        status: 'active',
        coinBalance: parsedBalance,
        withdrawnCoins: parsedWithdrawn,
        withdrawnExpiringDate: cleanWithdrawnExpiry,
        notes: notes.trim() || null,
      })
      ok = Boolean(created)
    }

    setSaving(false)
    if (ok) onClose()
  }

  const showPhoneSelect = Boolean(account) || !defaultDeviceName

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md card-surface rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {account ? 'Edit Account' : 'Add Shopee Account'}
            </h2>
            {!account && defaultDeviceName && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF8566] shrink-0">
                <Smartphone className="w-3 h-3" />
                {defaultDeviceName}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Gmail <span className="text-[#EE4D2D]">*</span>
            </label>
            <input
              type="email"
              required
              autoFocus
              value={gmail}
              onChange={(e) => setGmail(e.target.value)}
              placeholder="e.g. hieu.main01@gmail.com"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
            />
          </div>

          {showPhoneSelect && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Phone
              </label>
              <AppSelect
                size="lg"
                ariaLabel="Phone"
                className="w-full"
                value={deviceName}
                onChange={setDeviceName}
                options={[
                  {
                    value: '',
                    label: 'Unassigned Phone',
                    icon: <Smartphone className="w-4 h-4 text-slate-400" />,
                  },
                  ...knownDevices.map((d) => ({
                    value: d,
                    label: d,
                    imageSrc: getPhoneThumb(d) ?? undefined,
                  })),
                ]}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unwithdrawn Coins
              </label>
              <input
                type="number"
                min={0}
                value={coinBalance}
                onChange={(e) => setCoinBalance(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Withdrawn Coins
              </label>
              <input
                type="number"
                min={0}
                value={withdrawnCoins}
                onChange={(e) => setWithdrawnCoins(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Withdrawn Coins Expiry Date
            </label>
            <input
              type="date"
              value={withdrawnExpiringDate}
              onChange={(e) => setWithdrawnExpiringDate(e.target.value)}
              disabled={(Number.parseInt(withdrawnCoins, 10) || 0) <= 0}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D] disabled:opacity-50"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Applies only to Withdrawn Coins.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
            />
          </div>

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
              <span>{account ? 'Save Changes' : 'Add Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
