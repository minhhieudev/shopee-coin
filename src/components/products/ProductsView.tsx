import { useMemo, useState } from 'react'
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Package,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { formatVnd, getAccountMonogram } from '../../lib/calculator'
import type { CustomerGroup, SavedProduct } from '../../types'
import { CustomerGroupModal } from './CustomerGroupModal'
import { ProductModal } from './ProductModal'
import { QrPreviewModal } from './QrPreviewModal'

type ProductFilterMode = 'all' | 'pending' | 'ordered'

export function ProductsView() {
  const customerGroups = useAppStore((s) => s.customerGroups)
  const savedProducts = useAppStore((s) => s.savedProducts)
  const deleteCustomerGroup = useAppStore((s) => s.deleteCustomerGroup)
  const deleteSavedProduct = useAppStore((s) => s.deleteSavedProduct)
  const toggleSavedProductStatus = useAppStore((s) => s.toggleSavedProductStatus)
  const pushToast = useAppStore((s) => s.pushToast)

  const [customerSearch, setCustomerSearch] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [filterMode, setFilterMode] = useState<ProductFilterMode>('all')
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    () => customerGroups[0]?.id ?? 'all',
  )

  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerGroup | null>(null)
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<SavedProduct | null>(null)
  const [qrPreviewProduct, setQrPreviewProduct] = useState<SavedProduct | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const customerMap = useMemo(
    () => new Map(customerGroups.map((g) => [g.id, g])),
    [customerGroups],
  )

  const kpi = useMemo(() => {
    let pendingCount = 0
    let orderedCount = 0
    let withLinkOrQr = 0
    for (const p of savedProducts) {
      if (p.status === 'pending') pendingCount++
      else if (p.status === 'ordered') orderedCount++
      if (p.productUrl || p.qrImageUrl) withLinkOrQr++
    }
    return {
      groupCount: customerGroups.length,
      productCount: savedProducts.length,
      pendingCount,
      orderedCount,
      withLinkOrQr,
    }
  }, [customerGroups, savedProducts])

  const statsByCustomer = useMemo(() => {
    const map = new Map<string, { total: number; pending: number }>()
    for (const p of savedProducts) {
      const cur = map.get(p.customerGroupId) ?? { total: 0, pending: 0 }
      cur.total += 1
      if (p.status === 'pending') cur.pending += 1
      map.set(p.customerGroupId, cur)
    }
    return map
  }, [savedProducts])

  const visibleCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    if (!q) return customerGroups
    return customerGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.phone ?? '').toLowerCase().includes(q) ||
        (g.notes ?? '').toLowerCase().includes(q),
    )
  }, [customerGroups, customerSearch])

  const activeCustomerId = useMemo(() => {
    if (selectedCustomerId === 'all') return 'all'
    if (customerGroups.some((g) => g.id === selectedCustomerId)) return selectedCustomerId
    return customerGroups[0]?.id ?? 'all'
  }, [selectedCustomerId, customerGroups])

  const selectedCustomerObj = useMemo(
    () => (activeCustomerId === 'all' ? null : customerMap.get(activeCustomerId) ?? null),
    [activeCustomerId, customerMap],
  )

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    return savedProducts.filter((p) => {
      if (activeCustomerId !== 'all' && p.customerGroupId !== activeCustomerId) return false
      if (filterMode === 'pending' && p.status !== 'pending') return false
      if (filterMode === 'ordered' && p.status !== 'ordered') return false
      if (q) {
        const custName = customerMap.get(p.customerGroupId)?.name ?? ''
        const hit =
          p.title.toLowerCase().includes(q) ||
          (p.notes ?? '').toLowerCase().includes(q) ||
          (p.productUrl ?? '').toLowerCase().includes(q) ||
          custName.toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [savedProducts, activeCustomerId, filterMode, productSearch, customerMap])

  const summary = useMemo(() => {
    let pending = 0
    let estimatedValue = 0
    for (const p of filteredProducts) {
      if (p.status === 'pending') pending++
      if (p.price && p.price > 0) estimatedValue += p.price * (p.quantity || 1)
    }
    return { total: filteredProducts.length, pending, estimatedValue }
  }, [filteredProducts])

  const handleCopyLink = async (p: SavedProduct) => {
    if (!p.productUrl) return
    try {
      await navigator.clipboard.writeText(p.productUrl)
      setCopiedId(p.id)
      pushToast('info', 'Copied product link!')
      setTimeout(() => setCopiedId((prev) => (prev === p.id ? null : prev)), 1500)
    } catch {
      pushToast('error', 'Clipboard access denied.')
    }
  }

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-3">
      {/* Top 4 KPI Cards */}
      <section className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="kpi-card-gradient rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Customer Groups
            </span>
            <span className="block text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums-inter">
              {kpi.groupCount}
            </span>
            <span className="block text-[11px] text-slate-400">named lists</span>
          </div>
          <span className="w-12 h-12 rounded-2xl border bg-[#FFF0EC] border-[#EE4D2D]/20 text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:border-[#EE4D2D]/30 flex items-center justify-center shrink-0">
            <Users className="w-7 h-7" strokeWidth={2.2} />
          </span>
        </div>

        <div className="kpi-card-gradient rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Saved Products
            </span>
            <span className="block text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums-inter">
              {kpi.productCount}
            </span>
            <span className="block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {kpi.orderedCount} ordered
            </span>
          </div>
          <span className="w-12 h-12 rounded-2xl border bg-amber-100/80 border-amber-300/60 text-amber-600 dark:bg-amber-950/60 dark:border-amber-700/60 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Package className="w-7 h-7" strokeWidth={2.2} />
          </span>
        </div>

        <div className="kpi-card-gradient rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pending Orders
            </span>
            <span className="block text-xl sm:text-2xl font-bold text-[#EE4D2D] dark:text-[#FF8566] tabular-nums-inter">
              {kpi.pendingCount}
            </span>
            <span className="block text-[11px] text-slate-400">waiting to buy</span>
          </div>
          <span className="w-12 h-12 rounded-2xl border bg-rose-100/80 border-rose-300/60 text-rose-600 dark:bg-rose-950/60 dark:border-rose-700/60 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Clock className="w-7 h-7" strokeWidth={2.2} />
          </span>
        </div>

        <div className="kpi-card-gradient rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              With QR / Link
            </span>
            <span className="block text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
              {kpi.withLinkOrQr}
            </span>
            <span className="block text-[11px] text-slate-400">ready to scan</span>
          </div>
          <span className="w-12 h-12 rounded-2xl border bg-emerald-100/80 border-emerald-300/60 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-700/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <QrCode className="w-7 h-7" strokeWidth={2.2} />
          </span>
        </div>
      </section>

      {/* Master-Detail Split Layout */}
      <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left Pane: Named Customer Groups */}
        <div className="lg:col-span-4 card-surface rounded-2xl flex flex-col min-h-[260px] lg:min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Customers</h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums-inter">
                  {customerGroups.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingCustomer(null)
                  setCustomerModalOpen(true)
                }}
                className="btn-primary-coral h-8 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                New Customer
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Filter customers..."
                className="w-full h-8.5 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedCustomerId('all')}
              className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                activeCustomerId === 'all'
                  ? 'bg-[#FFF5F2] border-[#EE4D2D]/30 dark:bg-[#EE4D2D]/15 dark:border-[#EE4D2D]/40'
                  : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-xs font-bold truncate ${
                    activeCustomerId === 'all'
                      ? 'text-[#EE4D2D] dark:text-[#FF8566]'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  All Customers
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {customerGroups.length} groups combined
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 tabular-nums-inter">
                {kpi.pendingCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    {kpi.pendingCount} pending
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {savedProducts.length}
                </span>
              </div>
            </button>

            {visibleCustomers.map((cust) => {
              const st = statsByCustomer.get(cust.id) ?? { total: 0, pending: 0 }
              const isSelected = activeCustomerId === cust.id
              const mono = getAccountMonogram(cust.name)
              return (
                <div
                  key={cust.id}
                  onClick={() => setSelectedCustomerId(cust.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedCustomerId(cust.id)
                    }
                  }}
                  className={`group w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFF5F2] border-[#EE4D2D]/30 dark:bg-[#EE4D2D]/15 dark:border-[#EE4D2D]/40'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={`w-8 h-8 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${mono.colorClass}`}
                      >
                        {mono.text}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold truncate ${
                            isSelected
                              ? 'text-[#EE4D2D] dark:text-[#FF8566]'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {cust.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {cust.notes || cust.phone || 'Saved product list'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 tabular-nums-inter">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingCustomer(cust)
                          setCustomerModalOpen(true)
                        }}
                        title="Edit customer"
                        aria-label={`Edit ${cust.name}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white dark:hover:bg-slate-700 transition-opacity cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          void deleteCustomerGroup(cust.id)
                        }}
                        title="Delete customer"
                        aria-label={`Delete ${cust.name}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      {st.pending > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                          {st.pending} pending
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700">
                        {st.total}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Pane: Saved Products Table */}
        <div className="lg:col-span-8 card-surface rounded-2xl flex flex-col min-h-[360px] lg:min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {selectedCustomerObj
                  ? `Saved Products — ${selectedCustomerObj.name}`
                  : 'All Saved Products'}
              </h2>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {selectedCustomerObj
                  ? [selectedCustomerObj.phone, selectedCustomerObj.notes].filter(Boolean).join(' · ') ||
                    'Links & QR codes saved for this customer'
                  : 'Product links & QR codes organized across all customer groups'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
                />
              </div>

              <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 gap-0.5">
                {(['all', 'pending', 'ordered'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFilterMode(m)}
                    className={`px-2 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      filterMode === m
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (customerGroups.length === 0) {
                    setEditingCustomer(null)
                    setCustomerModalOpen(true)
                    return
                  }
                  setEditingProduct(null)
                  setProductModalOpen(true)
                }}
                className="btn-primary-coral h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <Package className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No saved products here yet
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Save a Shopee product link or upload a QR code for this customer group.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (customerGroups.length === 0) {
                    setEditingCustomer(null)
                    setCustomerModalOpen(true)
                    return
                  }
                  setEditingProduct(null)
                  setProductModalOpen(true)
                }}
                className="mt-4 btn-primary-coral h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Product
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2 w-[33%]">Product</th>
                    <th className="py-2.5 px-2 w-[26%]">Link / QR</th>
                    <th className="py-2.5 px-2 text-right w-[15%]">Qty &amp; Price</th>
                    <th className="py-2.5 px-2 w-[14%]">Status</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-[12%]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {filteredProducts.map((p) => {
                    const cust = customerMap.get(p.customerGroupId)
                    const hasQrOrLink = Boolean(p.productUrl || p.qrImageUrl)
                    const isOrdered = p.status === 'ordered'

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 pl-4 pr-2">
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                              {p.title}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              {activeCustomerId === 'all' && cust && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF8566]">
                                  {cust.name}
                                </span>
                              )}
                              {p.notes && (
                                <span className="text-[11px] text-slate-400 truncate">
                                  {p.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {p.productUrl && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyLink(p)}
                                  className="h-7 px-2 rounded-lg border border-green-500 bg-transparent text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  {copiedId === p.id ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  {copiedId === p.id ? 'Copied' : 'Copy Link'}
                                </button>
                                <a
                                  href={p.productUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Open product link"
                                  className="p-1.5 rounded-lg border border-teal-500 bg-transparent text-teal-600 hover:bg-teal-50/70 hover:border-teal-600 dark:border-teal-400 dark:text-teal-400 dark:hover:bg-teal-950/30 transition-colors"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </>
                            )}
                            {hasQrOrLink && (
                              <button
                                type="button"
                                aria-label={`View QR for ${p.title}`}
                                onClick={() => setQrPreviewProduct(p)}
                                className="h-7 px-2 rounded-lg border border-indigo-600/80 bg-transparent text-indigo-700 hover:bg-indigo-50/70 hover:border-indigo-700 dark:border-indigo-400/75 dark:text-indigo-300 dark:hover:bg-indigo-950/30 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                QR
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-2 text-right whitespace-nowrap tabular-nums-inter">
                          <div className="flex flex-col items-end leading-tight">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {p.price && p.price > 0 ? formatVnd(p.price) : '—'}
                            </span>
                            <span className="text-[11px] text-slate-400">Qty: {p.quantity || 1}</span>
                          </div>
                        </td>

                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Toggle status for ${p.title}`}
                            onClick={() => void toggleSavedProductStatus(p.id)}
                            title="Click to toggle Pending / Ordered"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                              isOrdered
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {isOrdered ? 'Ordered' : 'Pending'}
                          </button>
                        </td>

                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p)
                                setProductModalOpen(true)
                              }}
                              title="Edit product"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#EE4D2D] hover:bg-orange-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteSavedProduct(p.id)}
                              title="Delete product"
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

          {/* Pinned Summary Footer */}
          <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums-inter">
            <span>
              Total Items: <strong className="text-slate-800 dark:text-white">{summary.total}</strong> ·{' '}
              Pending: <strong className="text-[#EE4D2D] dark:text-[#FF8566]">{summary.pending}</strong>
            </span>
            <span>
              Total Estimated Value:{' '}
              <strong className="text-slate-900 dark:text-white">
                {formatVnd(summary.estimatedValue)}
              </strong>
            </span>
          </div>
        </div>
      </section>

      <CustomerGroupModal
        open={customerModalOpen}
        customer={editingCustomer}
        onClose={() => {
          setCustomerModalOpen(false)
          setEditingCustomer(null)
        }}
        onSaved={(id) => setSelectedCustomerId(id)}
      />

      <ProductModal
        open={productModalOpen}
        product={editingProduct}
        defaultCustomerGroupId={activeCustomerId !== 'all' ? activeCustomerId : undefined}
        onClose={() => {
          setProductModalOpen(false)
          setEditingProduct(null)
        }}
      />

      <QrPreviewModal
        product={qrPreviewProduct}
        customerName={
          qrPreviewProduct ? customerMap.get(qrPreviewProduct.customerGroupId)?.name : undefined
        }
        onClose={() => setQrPreviewProduct(null)}
      />
    </div>
  )
}
