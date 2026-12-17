import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useAppStore } from './store/useAppStore'
import { AuthView } from './components/auth/AuthView'
import { AppShell } from './components/layout/AppShell'
import { BrandLogo } from './components/common/BrandLogo'
import { ToastContainer } from './components/common/ToastContainer'
import { AccountsView } from './components/accounts/AccountsView'
import { AccountModal } from './components/accounts/AccountModal'
import { BulkImportModal } from './components/accounts/BulkImportModal'
import { AccountDetailDrawer } from './components/accounts/AccountDetailDrawer'
import { PhonesView } from './components/phones/PhonesView'
import { ProductsView } from './components/products/ProductsView'
import { VouchersView } from './components/vouchers/VouchersView'
import { DashboardView } from './components/dashboard/DashboardView'
import { SettingsView } from './components/settings/SettingsView'
import type { ShopeeAccount } from './types'

export function App() {
  const user = useAppStore((s) => s.user)
  const authInitialized = useAppStore((s) => s.authInitialized)
  const isLoading = useAppStore((s) => s.isLoading)
  const activeTab = useAppStore((s) => s.activeTab)
  const darkMode = useAppStore((s) => s.darkMode)
  const quickAddAccountOpen = useAppStore((s) => s.quickAddAccountOpen)
  const setQuickAddAccountOpen = useAppStore((s) => s.setQuickAddAccountOpen)
  const initAuth = useAppStore((s) => s.initAuth)

  const [editingAccount, setEditingAccount] = useState<ShopeeAccount | null>(null)
  const [defaultPhoneName, setDefaultPhoneName] = useState<string | null>(null)
  const [accountModalOpen, setAccountModalOpen] = useState(false)
  const [bulkImportOpen, setBulkImportOpen] = useState(false)

  useEffect(() => {
    const cleanup = initAuth()
    return cleanup
  }, [initAuth])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  const openAccountModal = (acc?: ShopeeAccount | null, phoneName?: string) => {
    setEditingAccount(acc ?? null)
    setDefaultPhoneName(phoneName ?? null)
    setAccountModalOpen(true)
  }

  const closeAccountModal = () => {
    setAccountModalOpen(false)
    setEditingAccount(null)
    setDefaultPhoneName(null)
    setQuickAddAccountOpen(false)
  }

  const isAccModalVisible = accountModalOpen || quickAddAccountOpen

  if (!authInitialized) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#0B0F19] flex flex-col items-center justify-center gap-4">
        <BrandLogo size="lg" showText={false} />
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-[#EE4D2D]" />
          <span>Connecting to Shopee Coin Manager...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <>
        <AuthView />
        <ToastContainer />
      </>
    )
  }

  return (
    <>
      <AppShell>
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#EE4D2D]" />
            <span>Loading your workspace...</span>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && <DashboardView />}
            {activeTab === 'phones' && <PhonesView onOpenAccountModal={openAccountModal} />}
            {(activeTab === 'accounts' || activeTab === 'farming') && (
              <AccountsView
                onOpenAccountModal={openAccountModal}
                onOpenBulkImport={() => setBulkImportOpen(true)}
              />
            )}
            {activeTab === 'vouchers' && <VouchersView />}
            {activeTab === 'products' && <ProductsView />}
            {activeTab === 'settings' && <SettingsView />}
          </>
        )}
      </AppShell>

      <AccountModal
        open={isAccModalVisible}
        account={quickAddAccountOpen ? null : editingAccount}
        defaultDeviceName={quickAddAccountOpen ? null : defaultPhoneName}
        onClose={closeAccountModal}
      />

      <BulkImportModal
        open={bulkImportOpen}
        onClose={() => setBulkImportOpen(false)}
      />

      <AccountDetailDrawer onEditAccount={(acc) => openAccountModal(acc)} />

      <ToastContainer />
    </>
  )
}

export default App
