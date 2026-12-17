import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

export function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts)
  const dismissToast = useAppStore((s) => s.dismissToast)

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none">
      {toasts.map((toast) => {
        const isErr = toast.type === 'error'
        const isSuccess = toast.type === 'success'
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border text-sm font-medium shadow-lg backdrop-blur-md transition-all ${
              isErr
                ? 'bg-rose-50/95 border-rose-200 text-rose-800 dark:bg-rose-950/90 dark:border-rose-800 dark:text-rose-200'
                : isSuccess
                  ? 'bg-emerald-50/95 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-900/95 border-slate-800 text-white dark:bg-slate-800/95 dark:border-slate-700'
            }`}
          >
            {isErr ? (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-0.5 rounded opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
