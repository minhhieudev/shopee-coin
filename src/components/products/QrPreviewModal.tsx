import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Check, Copy, Download, ExternalLink, QrCode, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import type { SavedProduct } from '../../types'

interface QrPreviewModalProps {
  product: SavedProduct | null
  customerName?: string
  onClose: () => void
}

export function QrPreviewModal({ product, customerName, onClose }: QrPreviewModalProps) {
  const pushToast = useAppStore((s) => s.pushToast)
  const [generatedQr, setGeneratedQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    setGeneratedQr(null)
    if (!product || product.qrImageUrl || !product.productUrl) return
    QRCode.toDataURL(product.productUrl, { width: 320, margin: 2 })
      .then((url) => {
        if (active) setGeneratedQr(url)
      })
      .catch(() => {
        if (active) setGeneratedQr(null)
      })
    return () => {
      active = false
    }
  }, [product])

  if (!product) return null

  const displayQr = product.qrImageUrl || generatedQr

  const handleCopyLink = async () => {
    if (!product.productUrl) return
    try {
      await navigator.clipboard.writeText(product.productUrl)
      setCopied(true)
      pushToast('info', 'Copied product link!')
      setTimeout(() => setCopied(false), 1500)
    } catch {
      pushToast('error', 'Clipboard access denied.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-sm card-surface rounded-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {product.title}
              </h2>
              {customerName && (
                <p className="text-[11px] text-slate-400 truncate">Customer: {customerName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR preview"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center gap-4">
          <div className="w-56 h-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white p-3 flex items-center justify-center">
            {displayQr ? (
              <img src={displayQr} alt={`QR code for ${product.title}`} className="w-full h-full object-contain" />
            ) : (
              <div className="text-center text-xs text-slate-400 space-y-1.5">
                <QrCode className="w-10 h-10 mx-auto text-slate-300" />
                <p>{product.productUrl ? 'Generating QR...' : 'No QR image available'}</p>
              </div>
            )}
          </div>

          {product.productUrl && (
            <p className="w-full text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2 truncate text-center">
              {product.productUrl}
            </p>
          )}

          <div className="w-full flex flex-wrap items-center justify-center gap-2">
            {product.productUrl && (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="flex-1 h-9 px-3 rounded-xl border border-green-500 bg-transparent text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Link'}
                </button>
                <a
                  href={product.productUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 rounded-xl border border-teal-500 bg-transparent text-teal-600 hover:bg-teal-50/70 hover:border-teal-600 dark:border-teal-400 dark:text-teal-400 dark:hover:bg-teal-950/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open
                </a>
              </>
            )}

            {displayQr && (
              <a
                href={displayQr}
                download={`qr-${product.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`}
                className="h-9 px-3 rounded-xl border border-indigo-600/80 bg-transparent text-indigo-700 hover:bg-indigo-50/70 hover:border-indigo-700 dark:border-indigo-400/75 dark:text-indigo-300 dark:hover:bg-indigo-950/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Save QR
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
