import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardPaste, FileSpreadsheet, Loader2, X } from 'lucide-react'
import { parseCsvAccounts, SAMPLE_CSV_TEMPLATE } from '../../lib/csvImport'
import { formatNumber } from '../../lib/calculator'
import { useAppStore } from '../../store/useAppStore'

interface BulkImportModalProps {
  open: boolean
  onClose: () => void
}

export function BulkImportModal({ open, onClose }: BulkImportModalProps) {
  const bulkCreateAccounts = useAppStore((s) => s.bulkCreateAccounts)
  const [rawText, setRawText] = useState('')
  const [importing, setImporting] = useState(false)

  const { rows, errors } = useMemo(() => parseCsvAccounts(rawText), [rawText])

  if (!open) return null

  const handleImport = async () => {
    if (rows.length === 0) return
    setImporting(true)
    const count = await bulkCreateAccounts(rows)
    setImporting(false)
    if (count > 0) {
      setRawText('')
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-3xl card-surface rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Bulk Import from Excel / Google Sheets / CSV
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Copy rows directly from Excel or Google Sheets and paste them below
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Column order:{' '}
              <strong className="text-slate-900 dark:text-white">
                Name · Gmail · Username · Phone Last 4 · Phone · Coins · Tags · Status · Notes
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_CSV_TEMPLATE)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-green-500 bg-transparent font-semibold text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 transition-colors cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Fill sample data
            </button>
          </div>

          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`Main Acc 01\thieu.main01@gmail.com\tshop_main_01\t8912\tiPhone 15 Pro\t45200\tMain; Priority\tActive\nShop Acc 02\ts23.shop01@gmail.com\ts23_01\t4401\tSamsung S23\t18900\tDeal Hunter\tActive`}
            className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#EE4D2D] focus:ring-3 focus:ring-[#EE4D2D]/15"
          />

          {errors.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errors.length} rows skipped:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {errors.slice(0, 5).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Detected {rows.length} valid accounts
                </span>
                <span className="text-slate-400">Previewing up to 50 rows</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Account Name</th>
                      <th className="px-3 py-2 font-semibold">Gmail</th>
                      <th className="px-3 py-2 font-semibold">Last 4</th>
                      <th className="px-3 py-2 font-semibold">Phone</th>
                      <th className="px-3 py-2 font-semibold text-right">Coins</th>
                      <th className="px-3 py-2 font-semibold">Tags</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.slice(0, 50).map((r, idx) => (
                      <tr key={idx} className="bg-white dark:bg-slate-900">
                        <td className="px-3 py-2 font-medium text-slate-900 dark:text-white">{r.name}</td>
                        <td className="px-3 py-2 text-slate-500">{r.gmail ?? '—'}</td>
                        <td className="px-3 py-2 text-slate-500 tabular-nums-inter">
                          {r.phoneLast4 ? `..${r.phoneLast4}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{r.deviceName ?? '—'}</td>
                        <td className="px-3 py-2 text-right font-semibold text-amber-600 tabular-nums-inter">
                          {formatNumber(r.coinBalance)}
                        </td>
                        <td className="px-3 py-2 text-slate-500">{r.tags.join(', ') || '—'}</td>
                        <td className="px-3 py-2">{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 bg-slate-50/70 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={rows.length === 0 || importing}
            onClick={() => void handleImport()}
            className="px-5 h-10 rounded-xl btn-primary-coral text-sm font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {importing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Import {rows.length > 0 ? `${rows.length} ` : ''}Accounts</span>
          </button>
        </div>
      </div>
    </div>
  )
}
