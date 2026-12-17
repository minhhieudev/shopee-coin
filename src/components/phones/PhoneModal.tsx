import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Smartphone, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import type { PhoneDevice } from '../../types'

interface PhoneModalProps {
  open: boolean
  phone?: PhoneDevice | null
  onClose: () => void
  onSaved?: (phoneName: string) => void
}

export function PhoneModal({ open, phone, onClose, onSaved }: PhoneModalProps) {
  const createPhone = useAppStore((s) => s.createPhone)
  const updatePhone = useAppStore((s) => s.updatePhone)

  const [name, setName] = useState('')
  const [model, setModel] = useState('')
  const [simInfo, setSimInfo] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (phone) {
      setName(phone.name)
      setModel(phone.model ?? '')
      setSimInfo(phone.simInfo ?? '')
      setNotes(phone.notes ?? '')
    } else {
      setName('')
      setModel('')
      setSimInfo('')
      setNotes('')
    }
  }, [open, phone])

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) {
      setError('Please enter a phone name.')
      return
    }

    setSaving(true)
    setError(null)

    let ok = false
    if (phone) {
      ok = await updatePhone(phone.id, {
        name: cleanName,
        model: model.trim() || null,
        simInfo: simInfo.trim() || null,
        notes: notes.trim() || null,
      })
    } else {
      const created = await createPhone({
        name: cleanName,
        model: model.trim() || null,
        simInfo: simInfo.trim() || null,
        notes: notes.trim() || null,
      })
      ok = Boolean(created)
    }

    setSaving(false)
    if (ok) {
      onSaved?.(cleanName)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md card-surface rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {phone ? 'Edit Phone' : 'Add Phone'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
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
              Phone Name <span className="text-[#EE4D2D]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. iPhone 15 Pro, Samsung S23, Oppo Reno 11"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Model / OS
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. iOS 18, Android 14"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                SIM / Carrier Info
              </label>
              <input
                type="text"
                value={simInfo}
                onChange={(e) => setSimInfo(e.target.value)}
                placeholder="e.g. Viettel ••••8912, Dual SIM"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Work profile setup, SIM slot details..."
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
              <span>{phone ? 'Save Changes' : 'Add Phone'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
