import { useEffect, useState, type ClipboardEvent, type ChangeEvent, type FormEvent } from 'react'
import { ImagePlus, Link2, Loader2, Package, Trash2, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import type { ProductStatus, SavedProduct } from '../../types'
import { AppSelect } from '../common/AppSelect'

interface ProductModalProps {
  open: boolean
  product?: SavedProduct | null
  defaultCustomerGroupId?: string | null
  onClose: () => void
}

const PRODUCT_STATUS_OPTIONS: Array<{ value: ProductStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'ordered', label: 'Ordered' },
  { value: 'archived', label: 'Archived' },
]

export function ProductModal({
  open,
  product,
  defaultCustomerGroupId,
  onClose,
}: ProductModalProps) {
  const customerGroups = useAppStore((s) => s.customerGroups)
  const createSavedProduct = useAppStore((s) => s.createSavedProduct)
  const updateSavedProduct = useAppStore((s) => s.updateSavedProduct)

  const [customerGroupId, setCustomerGroupId] = useState('')
  const [title, setTitle] = useState('')
  const [productUrl, setProductUrl] = useState('')
  const [qrImageUrl, setQrImageUrl] = useState('')
  const [price, setPrice] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [status, setStatus] = useState<ProductStatus>('pending')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (product) {
      setCustomerGroupId(product.customerGroupId)
      setTitle(product.title)
      setProductUrl(product.productUrl ?? '')
      setQrImageUrl(product.qrImageUrl ?? '')
      setPrice(product.price !== undefined && product.price !== null ? String(product.price) : '')
      setQuantity(String(product.quantity ?? 1))
      setStatus(product.status)
      setNotes(product.notes ?? '')
    } else {
      setCustomerGroupId(defaultCustomerGroupId || customerGroups[0]?.id || '')
      setTitle('')
      setProductUrl('')
      setQrImageUrl('')
      setPrice('')
      setQuantity('1')
      setStatus('pending')
      setNotes('')
    }
  }, [open, product, defaultCustomerGroupId, customerGroups])

  if (!open) return null

  const readImageFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrImageUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) readImageFile(file)
  }

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          e.preventDefault()
          readImageFile(file)
          break
        }
      }
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!customerGroupId) {
      setError('Please select a customer group.')
      return
    }
    if (!title.trim()) {
      setError('Please enter a product name.')
      return
    }
    if (!productUrl.trim() && !qrImageUrl.trim()) {
      setError('Please provide either a Product Link or a QR Code image.')
      return
    }

    setSaving(true)
    setError(null)

    const parsedPrice = price.trim() ? Math.max(0, Number.parseInt(price.replace(/[^\d]/g, ''), 10) || 0) : null
    const parsedQty = Math.max(1, Number.parseInt(quantity, 10) || 1)

    let ok = false
    if (product) {
      ok = await updateSavedProduct(product.id, {
        customerGroupId,
        title: title.trim(),
        productUrl: productUrl.trim() || null,
        qrImageUrl: qrImageUrl.trim() || null,
        price: parsedPrice,
        quantity: parsedQty,
        status,
        notes: notes.trim() || null,
      })
    } else {
      const created = await createSavedProduct({
        customerGroupId,
        title: title.trim(),
        productUrl: productUrl.trim() || null,
        qrImageUrl: qrImageUrl.trim() || null,
        price: parsedPrice,
        quantity: parsedQty,
        status,
        notes: notes.trim() || null,
      })
      ok = Boolean(created)
    }

    setSaving(false)
    if (ok) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onPaste={handlePaste}
    >
      <div className="w-full max-w-lg card-surface rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {product ? 'Edit Saved Product' : 'Add Saved Product'}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Customer Group <span className="text-[#EE4D2D]">*</span>
              </label>
              <AppSelect
                size="lg"
                ariaLabel="Customer Group"
                className="w-full"
                value={customerGroupId}
                onChange={setCustomerGroupId}
                options={customerGroups.map((g) => ({
                  value: g.id,
                  label: g.name,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <AppSelect
                size="lg"
                ariaLabel="Product Status"
                className="w-full"
                value={status}
                onChange={(v) => setStatus(v as ProductStatus)}
                options={PRODUCT_STATUS_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Product Name <span className="text-[#EE4D2D]">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Anker Nano II 65W GaN Charger"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Product Link (Shopee URL)
              </label>
              <div className="relative">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  placeholder="https://shopee.vn/..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Any saved link automatically generates a scannable QR code.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Custom QR Image (URL or Upload / Paste Image)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={qrImageUrl.startsWith('data:') ? 'Uploaded / Pasted QR Image' : qrImageUrl}
                  onChange={(e) => setQrImageUrl(e.target.value)}
                  readOnly={qrImageUrl.startsWith('data:')}
                  placeholder="Paste QR image URL or Ctrl+V an image..."
                  className="flex-1 min-w-[180px] h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
                />
                <label className="h-9 px-3 rounded-xl border border-green-500 bg-transparent text-xs font-semibold text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Upload QR
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {qrImageUrl && (
                  <button
                    type="button"
                    onClick={() => setQrImageUrl('')}
                    className="h-9 px-2.5 rounded-xl border border-rose-600/80 bg-transparent text-rose-700 hover:bg-rose-50/70 hover:border-rose-700 dark:border-rose-400/75 dark:text-rose-300 dark:hover:bg-rose-950/30 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
              </div>
              {qrImageUrl && (
                <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 inline-block">
                  <img
                    src={qrImageUrl}
                    alt="QR preview"
                    className="w-20 h-20 object-contain rounded-lg bg-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Reference Price (₫)
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 490000"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Variant / Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Color, size, voucher conditions..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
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
              <span>{product ? 'Save Changes' : 'Save Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
