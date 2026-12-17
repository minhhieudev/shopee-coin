import { create } from 'zustand'
import type { RealtimeChannel, User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { createDemoDataset } from '../lib/demoData'
import {
  mapAccountFromDb,
  mapDailyLogFromDb,
  mapTaskTypeFromDb,
  mapTransactionFromDb,
  mapVoucherFromDb,
  mapVoucherPresetFromDb,
  type DbCoinTaskType,
  type DbCoinTransaction,
  type DbDailyTaskLog,
  type DbShopeeAccount,
  type DbVoucher,
  type DbVoucherPreset,
} from '../lib/mappers'
import {
  getPastVietnamDateKeys,
  getVietnamDateKey,
  getVietnamMonthKey,
  getYesterdayVietnamDateKey,
} from '../lib/date'
import type {
  AccountInput,
  AccountStatus,
  ActiveTab,
  BackupPayload,
  CoinTaskType,
  CoinTransaction,
  CustomerGroup,
  CustomerGroupInput,
  DailyTaskLog,
  ParsedCsvAccount,
  PhoneDevice,
  PhoneDeviceInput,
  SavedProduct,
  SavedProductInput,
  ShopeeAccount,
  TaskTypeInput,
  ToastMessage,
  Voucher,
  VoucherInput,
  VoucherPreset,
  VoucherPresetInput,
} from '../types'

interface PersistedPrefs {
  activeTab: ActiveTab
  darkMode: boolean
  privacyMode: boolean
  groupByDevice: boolean
}

const PREFS_KEY = 'scm_prefs_v1'
const SEEDED_PRESETS_KEY_PREFIX = 'scm_presets_seeded_'
const LOCAL_ADMIN_KEY = 'scm_local_admin_v8'
const LOCAL_ADMIN_USER_ID = 'local-admin-001'

interface LocalAdminStorage {
  signedIn: boolean
  phones: PhoneDevice[]
  accounts: ShopeeAccount[]
  taskTypes: CoinTaskType[]
  dailyLogs: DailyTaskLog[]
  vouchers: Voucher[]
  voucherPresets: VoucherPreset[]
  transactions: CoinTransaction[]
  customerGroups: CustomerGroup[]
  savedProducts: SavedProduct[]
}

function buildDefaultLocalAdminWorkspace(): LocalAdminStorage {
  const demo = createDemoDataset()
  return {
    signedIn: true,
    phones: demo.phones.map((p) => ({ ...p, userId: LOCAL_ADMIN_USER_ID })),
    accounts: demo.accounts.map((a) => ({ ...a, userId: LOCAL_ADMIN_USER_ID })),
    taskTypes: demo.taskTypes.map((t) => ({ ...t, userId: LOCAL_ADMIN_USER_ID })),
    dailyLogs: demo.dailyLogs.map((l) => ({ ...l, userId: LOCAL_ADMIN_USER_ID })),
    vouchers: demo.vouchers.map((v) => ({ ...v, userId: LOCAL_ADMIN_USER_ID })),
    voucherPresets: demo.voucherPresets.map((p) => ({ ...p, userId: LOCAL_ADMIN_USER_ID })),
    transactions: demo.transactions.map((tx) => ({ ...tx, userId: LOCAL_ADMIN_USER_ID })),
    customerGroups: demo.customerGroups.map((g) => ({ ...g, userId: LOCAL_ADMIN_USER_ID })),
    savedProducts: demo.savedProducts.map((p) => ({ ...p, userId: LOCAL_ADMIN_USER_ID })),
  }
}

function syncPhonesFromAccounts(
  existingPhones: PhoneDevice[],
  accounts: ShopeeAccount[],
  userId: string,
): PhoneDevice[] {
  const seen = new Set(existingPhones.map((p) => p.name.trim().toLowerCase()))
  const added: PhoneDevice[] = []
  const nowIso = new Date().toISOString()

  for (const acc of accounts) {
    const devName = acc.deviceName?.trim()
    if (!devName) continue
    const key = devName.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    added.push({
      id: genLocalId('phone'),
      userId,
      name: devName,
      model: null,
      simInfo: null,
      status: 'active',
      notes: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
  }

  return added.length > 0 ? [...existingPhones, ...added] : existingPhones
}

function loadLocalAdminData(): LocalAdminStorage | null {
  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LocalAdminStorage>
    if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.taskTypes)) return null
    const phones = Array.isArray(parsed.phones) ? parsed.phones : []
    return {
      signedIn: Boolean(parsed.signedIn),
      phones: syncPhonesFromAccounts(phones, parsed.accounts, LOCAL_ADMIN_USER_ID),
      accounts: parsed.accounts,
      taskTypes: parsed.taskTypes,
      dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : [],
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
      voucherPresets: Array.isArray(parsed.voucherPresets) ? parsed.voucherPresets : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      customerGroups: Array.isArray(parsed.customerGroups) ? parsed.customerGroups : [],
      savedProducts: Array.isArray(parsed.savedProducts) ? parsed.savedProducts : [],
    }
  } catch {
    return null
  }
}

function saveLocalAdminData(data: LocalAdminStorage) {
  try {
    localStorage.setItem(LOCAL_ADMIN_KEY, JSON.stringify(data))
  } catch {
    // ignore storage errors
  }
}

function createLocalAdminUser(): User {
  return {
    id: LOCAL_ADMIN_USER_ID,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'admin',
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  } as User
}

function loadPrefs(): PersistedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPrefs>
      return {
        activeTab:
          parsed.activeTab && parsed.activeTab !== 'farming' ? parsed.activeTab : 'accounts',
        darkMode: Boolean(parsed.darkMode),
        privacyMode: Boolean(parsed.privacyMode),
        groupByDevice: parsed.groupByDevice ?? true,
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    activeTab: 'accounts',
    darkMode: false,
    privacyMode: false,
    groupByDevice: true,
  }
}

function savePrefs(prefs: PersistedPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // ignore storage errors
  }
}

function createDemoUser(): User {
  return {
    id: 'demo-user-001',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'minhhieudev@gmail.com',
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  } as User
}

interface PrevStreakInfo {
  streak: number
  lastCheckinDate: string | null | undefined
}

interface AppState {
  user: User | null
  isDemoMode: boolean
  isLocalAdmin: boolean
  authInitialized: boolean
  authLoading: boolean
  authError: string | null

  phones: PhoneDevice[]
  accounts: ShopeeAccount[]
  taskTypes: CoinTaskType[]
  dailyLogs: DailyTaskLog[]
  vouchers: Voucher[]
  voucherPresets: VoucherPreset[]
  transactions: CoinTransaction[]
  customerGroups: CustomerGroup[]
  savedProducts: SavedProduct[]

  activeTab: ActiveTab
  darkMode: boolean
  privacyMode: boolean
  groupByDevice: boolean

  isLoading: boolean
  isSyncing: boolean
  lastSyncedAt: string | null
  todayDateKey: string
  toasts: ToastMessage[]
  quickAddAccountOpen: boolean
  selectedDrawerAccountId: string | null
  prevStreakByAccountId: Record<string, PrevStreakInfo>

  // UI Actions
  setActiveTab: (tab: ActiveTab) => void
  toggleDarkMode: () => void
  togglePrivacyMode: () => void
  setGroupByDevice: (val: boolean) => void
  setQuickAddAccountOpen: (open: boolean) => void
  setSelectedDrawerAccountId: (id: string | null) => void
  pushToast: (type: ToastMessage['type'], message: string) => void
  dismissToast: (id: string) => void

  // Auth & Demo Mode
  initAuth: () => () => void
  enterDemoMode: (initialTab?: ActiveTab) => void
  exitDemoMode: () => void
  resetDemoData: () => void
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  clearAuthError: () => void
  fetchAllData: (silent?: boolean) => Promise<void>

  // Daily Farming (Optimistic UI)
  toggleTask: (accountId: string, taskTypeId: string) => Promise<void>
  completeAllTasksForAccount: (accountId: string) => Promise<void>
  completeAllTasksForGroup: (accountIds: string[]) => Promise<void>

  // Phones
  createPhone: (input: PhoneDeviceInput) => Promise<PhoneDevice | null>
  updatePhone: (id: string, patch: Partial<PhoneDeviceInput>) => Promise<boolean>
  deletePhone: (id: string) => Promise<boolean>

  // Accounts
  createAccount: (input: AccountInput) => Promise<ShopeeAccount | null>
  updateAccount: (id: string, input: Partial<AccountInput>) => Promise<boolean>
  deleteAccount: (id: string) => Promise<boolean>
  bulkCreateAccounts: (rows: ParsedCsvAccount[]) => Promise<number>
  bulkUpdateAccounts: (
    ids: string[],
    patch: { status?: AccountStatus; addTag?: string; deviceName?: string },
  ) => Promise<boolean>
  bulkDeleteAccounts: (ids: string[]) => Promise<boolean>
  setAccountBalance: (accountId: string, newBalance: number, note?: string) => Promise<boolean>
  setAccountWithdrawnCoins: (accountId: string, newWithdrawn: number, note?: string) => Promise<boolean>
  setAccountWithdrawnExpiry: (accountId: string, expiryDate: string | null) => Promise<boolean>
  withdrawAllCoins: (accountId: string) => Promise<boolean>
  markAccountVoucherUsed: (accountId: string) => Promise<boolean>
  resetAccountVoucherUsed: (accountId: string) => Promise<boolean>
  bulkSetAccountVoucherUsed: (accountIds: string[], used: boolean) => Promise<boolean>
  setAccountMonthlyLimitReached: (accountId: string, reached: boolean) => Promise<boolean>
  bulkSetAccountMonthlyLimit: (accountIds: string[], reached: boolean) => Promise<boolean>
  fetchAccountTransactions: (accountId: string) => Promise<CoinTransaction[]>

  // Vouchers & Presets
  createVoucher: (accountId: string, input: VoucherInput) => Promise<Voucher | null>
  bulkAssignVoucher: (accountIds: string[], input: VoucherInput) => Promise<number>
  updateVoucher: (id: string, input: Partial<VoucherInput>) => Promise<boolean>
  deleteVoucher: (id: string) => Promise<boolean>
  markVoucherUsed: (voucherId: string, coinsSpent?: number) => Promise<boolean>
  createVoucherPreset: (input: VoucherPresetInput) => Promise<VoucherPreset | null>
  deleteVoucherPreset: (id: string) => Promise<boolean>

  // Customers & Saved Products
  createCustomerGroup: (input: CustomerGroupInput) => Promise<CustomerGroup | null>
  updateCustomerGroup: (id: string, patch: Partial<CustomerGroupInput>) => Promise<boolean>
  deleteCustomerGroup: (id: string) => Promise<boolean>
  createSavedProduct: (input: SavedProductInput) => Promise<SavedProduct | null>
  updateSavedProduct: (id: string, patch: Partial<SavedProductInput>) => Promise<boolean>
  deleteSavedProduct: (id: string) => Promise<boolean>
  toggleSavedProductStatus: (id: string) => Promise<boolean>

  // Task Types & Backup
  updateTaskType: (id: string, patch: Partial<TaskTypeInput>) => Promise<boolean>
  createTaskType: (input: TaskTypeInput) => Promise<CoinTaskType | null>
  deleteTaskType: (id: string) => Promise<boolean>
  exportBackupJson: () => BackupPayload
  importBackupJson: (rawJson: string) => Promise<{ accounts: number; vouchers: number; presets: number }>
}

const initialPrefs = loadPrefs()

const DEFAULT_TASK_TYPES = [
  {
    key: 'checkin',
    label: 'Daily Check-in',
    icon: 'calendar-check',
    default_coins: 100,
    max_daily_turns: 1,
    is_active: true,
    sort_order: 1,
  },
  {
    key: 'live',
    label: 'Shopee Live',
    icon: 'radio',
    default_coins: 300,
    max_daily_turns: 1,
    is_active: true,
    sort_order: 2,
  },
  {
    key: 'video',
    label: 'Shopee Video',
    icon: 'play-circle',
    default_coins: 200,
    max_daily_turns: 1,
    is_active: true,
    sort_order: 3,
  },
]

const DEFAULT_VOUCHER_PRESETS = [
  {
    title: '20k off min 0₫',
    discount_type: 'fixed',
    discount_value: 20000,
    max_discount: null,
    min_order_value: 0,
  },
  {
    title: '50% off max 30k',
    discount_type: 'percent',
    discount_value: 50,
    max_discount: 30000,
    min_order_value: 0,
  },
  {
    title: 'Freeship 0₫ min',
    discount_type: 'freeship',
    discount_value: 15000,
    max_discount: 15000,
    min_order_value: 0,
  },
  {
    title: '15k off min 50k',
    discount_type: 'fixed',
    discount_value: 15000,
    max_discount: null,
    min_order_value: 50000,
  },
]

function persistCurrentPrefs(state: AppState) {
  savePrefs({
    activeTab: state.activeTab,
    darkMode: state.darkMode,
    privacyMode: state.privacyMode,
    groupByDevice: state.groupByDevice,
  })
}

function genLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

const VALID_TABS: ActiveTab[] = [
  'dashboard',
  'phones',
  'farming',
  'accounts',
  'vouchers',
  'products',
  'best-deal',
  'settings',
]

let realtimeChannel: RealtimeChannel | null = null
let realtimeRefreshTimer: ReturnType<typeof setTimeout> | null = null
let bootstrappedUserId: string | null = null

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  isDemoMode: false,
  isLocalAdmin: false,
  authInitialized: false,
  authLoading: false,
  authError: null,

  phones: [],
  accounts: [],
  taskTypes: [],
  dailyLogs: [],
  vouchers: [],
  voucherPresets: [],
  transactions: [],
  customerGroups: [],
  savedProducts: [],

  activeTab: initialPrefs.activeTab,
  darkMode: initialPrefs.darkMode,
  privacyMode: initialPrefs.privacyMode,
  groupByDevice: initialPrefs.groupByDevice,

  isLoading: false,
  isSyncing: false,
  lastSyncedAt: null,
  todayDateKey: getVietnamDateKey(),
  toasts: [],
  quickAddAccountOpen: false,
  selectedDrawerAccountId: null,
  prevStreakByAccountId: {},

  setActiveTab: (tab) => {
    set({ activeTab: tab })
    persistCurrentPrefs(get())
  },

  toggleDarkMode: () => {
    set((s) => ({ darkMode: !s.darkMode }))
    persistCurrentPrefs(get())
  },

  togglePrivacyMode: () => {
    set((s) => ({ privacyMode: !s.privacyMode }))
    persistCurrentPrefs(get())
  },

  setGroupByDevice: (val) => {
    set({ groupByDevice: val })
    persistCurrentPrefs(get())
  },

  setQuickAddAccountOpen: (open) => set({ quickAddAccountOpen: open }),

  setSelectedDrawerAccountId: (id) => set({ selectedDrawerAccountId: id }),

  pushToast: (type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    set((s) => ({
      toasts: [...s.toasts.slice(-3), { id, type, message }],
    }))
    setTimeout(() => {
      get().dismissToast(id)
    }, 3600)
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
  },

  clearAuthError: () => set({ authError: null }),

  enterDemoMode: (initialTab) => {
    const demo = createDemoDataset()
    const targetTab = initialTab ?? get().activeTab
    set({
      user: createDemoUser(),
      isDemoMode: true,
      isLocalAdmin: false,
      authInitialized: true,
      authError: null,
      isLoading: false,
      isSyncing: false,
      phones: demo.phones,
      accounts: demo.accounts,
      taskTypes: demo.taskTypes,
      dailyLogs: demo.dailyLogs,
      vouchers: demo.vouchers,
      voucherPresets: demo.voucherPresets,
      transactions: demo.transactions,
      customerGroups: demo.customerGroups,
      savedProducts: demo.savedProducts,
      todayDateKey: getVietnamDateKey(),
      lastSyncedAt: new Date().toISOString(),
      activeTab: targetTab,
      selectedDrawerAccountId: null,
    })
  },

  exitDemoMode: () => {
    if (get().isLocalAdmin) {
      const existing = loadLocalAdminData()
      if (existing) {
        saveLocalAdminData({ ...existing, signedIn: false })
      }
    }
    set({
      user: null,
      isDemoMode: false,
      isLocalAdmin: false,
      phones: [],
      accounts: [],
      taskTypes: [],
      dailyLogs: [],
      vouchers: [],
      voucherPresets: [],
      transactions: [],
      customerGroups: [],
      savedProducts: [],
      selectedDrawerAccountId: null,
    })
  },

  resetDemoData: () => {
    if (!get().isDemoMode) return
    const demo = createDemoDataset()
    set({
      phones: demo.phones,
      accounts: demo.accounts,
      taskTypes: demo.taskTypes,
      dailyLogs: demo.dailyLogs,
      vouchers: demo.vouchers,
      voucherPresets: demo.voucherPresets,
      transactions: demo.transactions,
      customerGroups: demo.customerGroups,
      savedProducts: demo.savedProducts,
      lastSyncedAt: new Date().toISOString(),
    })
    get().pushToast('info', 'Demo dataset has been reset.')
  },

  initAuth: () => {
    const params = new URLSearchParams(window.location.search)
    const demoRequested = params.get('demo') === '1'
    const tabParam = params.get('tab') as ActiveTab | null
    const requestedTab = tabParam && VALID_TABS.includes(tabParam) ? tabParam : undefined

    const restoreLocalAdmin = () => {
      const saved = loadLocalAdminData()
      if (!saved?.signedIn) return false
      set({
        user: createLocalAdminUser(),
        isDemoMode: true,
        isLocalAdmin: true,
        authInitialized: true,
        authError: null,
        isLoading: false,
        isSyncing: false,
        phones: saved.phones,
        accounts: saved.accounts,
        taskTypes: saved.taskTypes,
        dailyLogs: saved.dailyLogs,
        vouchers: saved.vouchers,
        voucherPresets: saved.voucherPresets,
        transactions: saved.transactions,
        customerGroups: saved.customerGroups,
        savedProducts: saved.savedProducts,
        todayDateKey: getVietnamDateKey(),
        lastSyncedAt: new Date().toISOString(),
        activeTab: requestedTab ?? get().activeTab,
      })
      return true
    }

    if (!isSupabaseConfigured) {
      if (demoRequested) {
        get().enterDemoMode(requestedTab)
        return () => {}
      }
      if (restoreLocalAdmin()) {
        return () => {}
      }
      set({
        authInitialized: true,
        authError: 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured in .env.local.',
      })
      return () => {}
    }

    const setupRealtimeAndBootstrap = async (user: User | null) => {
      if (!user) {
        if (demoRequested && !get().isDemoMode) {
          get().enterDemoMode(requestedTab)
          return
        }
        if (get().isDemoMode) return
        if (restoreLocalAdmin()) return
        bootstrappedUserId = null
        if (realtimeChannel) {
          void supabase.removeChannel(realtimeChannel)
          realtimeChannel = null
        }
        set({
          user: null,
          isDemoMode: false,
          authInitialized: true,
          phones: [],
          accounts: [],
          taskTypes: [],
          dailyLogs: [],
          vouchers: [],
          voucherPresets: [],
          transactions: [],
          customerGroups: [],
          savedProducts: [],
        })
        return
      }

      set({ user, isDemoMode: false, authInitialized: true })

      if (bootstrappedUserId !== user.id) {
        bootstrappedUserId = user.id
        await ensureDefaultUserSetup(user.id)
        await get().fetchAllData(false)

        if (realtimeChannel) {
          void supabase.removeChannel(realtimeChannel)
        }
        const scheduleSilentSync = () => {
          if (realtimeRefreshTimer) clearTimeout(realtimeRefreshTimer)
          realtimeRefreshTimer = setTimeout(() => {
            void get().fetchAllData(true)
          }, 600)
        }

        realtimeChannel = supabase
          .channel(`scm-sync-${user.id}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'shopee_accounts', filter: `user_id=eq.${user.id}` },
            scheduleSilentSync,
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'daily_task_logs', filter: `user_id=eq.${user.id}` },
            scheduleSilentSync,
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'vouchers', filter: `user_id=eq.${user.id}` },
            scheduleSilentSync,
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'coin_task_types', filter: `user_id=eq.${user.id}` },
            scheduleSilentSync,
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'voucher_presets', filter: `user_id=eq.${user.id}` },
            scheduleSilentSync,
          )
          .subscribe()
      }
    }

    void supabase.auth.getSession().then(({ data }) => {
      void setupRealtimeAndBootstrap(data.session?.user ?? null)
    })

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      void setupRealtimeAndBootstrap(session?.user ?? null)
    })

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && get().user && !get().isDemoMode) {
        const currentVnDate = getVietnamDateKey()
        if (currentVnDate !== get().todayDateKey) {
          set({ todayDateKey: currentVnDate })
        }
        void get().fetchAllData(true)
      }
    }

    const midnightTimer = setInterval(() => {
      const currentVnDate = getVietnamDateKey()
      if (currentVnDate !== get().todayDateKey) {
        set({ todayDateKey: currentVnDate })
        if (get().user && !get().isDemoMode) {
          void get().fetchAllData(true)
          get().pushToast('info', 'New day started (00:00 GMT+7) — Daily tasks reset.')
        }
      }
    }, 60_000)

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      authSub.subscription.unsubscribe()
      document.removeEventListener('visibilitychange', handleVisibility)
      clearInterval(midnightTimer)
      if (realtimeRefreshTimer) clearTimeout(realtimeRefreshTimer)
      if (realtimeChannel) {
        void supabase.removeChannel(realtimeChannel)
        realtimeChannel = null
      }
    }
  },

  signIn: async (email, password) => {
    const cleanIdentity = email.trim().toLowerCase()
    if (cleanIdentity === 'admin' && password === '1234567') {
      const existing = loadLocalAdminData()
      const data = existing
        ? { ...existing, signedIn: true }
        : buildDefaultLocalAdminWorkspace()
      saveLocalAdminData(data)
      set({
        user: createLocalAdminUser(),
        isDemoMode: true,
        isLocalAdmin: true,
        authInitialized: true,
        authLoading: false,
        authError: null,
        isLoading: false,
        isSyncing: false,
        phones: data.phones,
        accounts: data.accounts,
        taskTypes: data.taskTypes,
        dailyLogs: data.dailyLogs,
        vouchers: data.vouchers,
        voucherPresets: data.voucherPresets,
        transactions: data.transactions,
        customerGroups: data.customerGroups,
        savedProducts: data.savedProducts,
        todayDateKey: getVietnamDateKey(),
        lastSyncedAt: new Date().toISOString(),
        selectedDrawerAccountId: null,
      })
      return true
    }

    set({ authLoading: true, authError: null })
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      set({
        authLoading: false,
        authError: translateAuthError(error.message),
      })
      return false
    }
    set({ authLoading: false, authError: null, isDemoMode: false, isLocalAdmin: false })
    return true
  },

  signUp: async (email, password) => {
    set({ authLoading: true, authError: null })
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
    if (error) {
      set({
        authLoading: false,
        authError: translateAuthError(error.message),
      })
      return false
    }
    if (!data.session) {
      set({
        authLoading: false,
        authError: 'Registration successful! Please check your email to confirm your account before signing in.',
      })
      return false
    }
    set({ authLoading: false, authError: null, isDemoMode: false, isLocalAdmin: false })
    return true
  },

  signOut: async () => {
    if (get().isDemoMode) {
      get().exitDemoMode()
      return
    }
    await supabase.auth.signOut()
    bootstrappedUserId = null
    set({
      user: null,
      isDemoMode: false,
      isLocalAdmin: false,
      phones: [],
      accounts: [],
      taskTypes: [],
      dailyLogs: [],
      vouchers: [],
      voucherPresets: [],
      transactions: [],
      customerGroups: [],
      savedProducts: [],
      selectedDrawerAccountId: null,
    })
  },

  fetchAllData: async (silent = false) => {
    if (get().isDemoMode) {
      set({ lastSyncedAt: new Date().toISOString() })
      return
    }
    const user = get().user
    if (!user) return

    if (silent) {
      set({ isSyncing: true })
    } else {
      set({ isLoading: true, isSyncing: true })
    }

    const todayKey = getVietnamDateKey()
    const oldestDateKey = getPastVietnamDateKeys(30)[0]

    try {
      const [accRes, taskRes, logRes, voucherRes, presetRes, txRes] = await Promise.all([
        supabase
          .from('shopee_accounts')
          .select('*')
          .eq('user_id', user.id)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('coin_task_types')
          .select('*')
          .eq('user_id', user.id)
          .order('sort_order', { ascending: true }),
        supabase
          .from('daily_task_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('date_key', oldestDateKey),
        supabase
          .from('vouchers')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('voucher_presets')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('coin_transactions')
          .select('*')
          .eq('user_id', user.id)
          .gte('created_at', `${oldestDateKey}T00:00:00+07:00`)
          .order('created_at', { ascending: false })
          .limit(300),
      ])

      const firstError =
        accRes.error || taskRes.error || logRes.error || voucherRes.error || presetRes.error || txRes.error
      if (firstError) throw firstError

      const mappedAccounts = ((accRes.data ?? []) as DbShopeeAccount[]).map(mapAccountFromDb)
      set((s) => ({
        phones: syncPhonesFromAccounts(s.phones, mappedAccounts, user.id),
        accounts: mappedAccounts,
        taskTypes: ((taskRes.data ?? []) as DbCoinTaskType[]).map(mapTaskTypeFromDb),
        dailyLogs: ((logRes.data ?? []) as DbDailyTaskLog[]).map(mapDailyLogFromDb),
        vouchers: ((voucherRes.data ?? []) as DbVoucher[]).map(mapVoucherFromDb),
        voucherPresets: ((presetRes.data ?? []) as DbVoucherPreset[]).map(mapVoucherPresetFromDb),
        transactions: ((txRes.data ?? []) as DbCoinTransaction[]).map(mapTransactionFromDb),
        todayDateKey: todayKey,
        lastSyncedAt: new Date().toISOString(),
      }))
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sync data.'
      get().pushToast('error', `Sync error: ${msg}`)
    } finally {
      set({ isLoading: false, isSyncing: false })
    }
  },

  toggleTask: async (accountId, taskTypeId) => {
    const state = get()
    const user = state.user
    if (!user) return

    const account = state.accounts.find((a) => a.id === accountId)
    const taskType = state.taskTypes.find((t) => t.id === taskTypeId)
    if (!account || !taskType) return

    const todayKey = getVietnamDateKey()
    const yesterdayKey = getYesterdayVietnamDateKey()
    const existingLog = state.dailyLogs.find(
      (l) => l.accountId === accountId && l.taskTypeId === taskTypeId && l.dateKey === todayKey,
    )

    const wasDone = Boolean(existingLog?.isDone)
    const willBeDone = !wasDone
    const coinsDelta = willBeDone ? taskType.defaultCoins : -(existingLog?.coinsEarned ?? taskType.defaultCoins)
    const nextBalance = Math.max(0, account.coinBalance + coinsDelta)
    const actualBalanceDelta = nextBalance - account.coinBalance
    const nowIso = new Date().toISOString()

    let nextStreak = account.checkinStreak
    let nextLastCheckinDate = account.lastCheckinDate
    const nextPrevMap = { ...state.prevStreakByAccountId }

    if (taskType.key === 'checkin') {
      if (willBeDone) {
        nextPrevMap[accountId] = {
          streak: account.checkinStreak,
          lastCheckinDate: account.lastCheckinDate,
        }
        if (account.lastCheckinDate === yesterdayKey) {
          nextStreak = account.checkinStreak + 1
        } else if (account.lastCheckinDate === todayKey) {
          nextStreak = account.checkinStreak
        } else {
          nextStreak = 1
        }
        nextLastCheckinDate = todayKey
      } else {
        const prev = nextPrevMap[accountId]
        if (prev) {
          nextStreak = prev.streak
          nextLastCheckinDate = prev.lastCheckinDate
          delete nextPrevMap[accountId]
        } else {
          nextStreak = Math.max(0, account.checkinStreak - 1)
          if (account.lastCheckinDate === todayKey) {
            nextLastCheckinDate = null
          }
        }
      }
    }

    const prevAccounts = state.accounts
    const prevLogs = state.dailyLogs
    const prevTransactions = state.transactions
    const prevStreakSnapshot = state.prevStreakByAccountId

    const optimisticLog: DailyTaskLog = existingLog
      ? {
          ...existingLog,
          completedTurns: willBeDone ? taskType.maxDailyTurns : 0,
          coinsEarned: willBeDone ? taskType.defaultCoins : 0,
          isDone: willBeDone,
          completedAt: willBeDone ? nowIso : null,
        }
      : {
          id: genLocalId('log'),
          userId: user.id,
          accountId,
          taskTypeId,
          dateKey: todayKey,
          completedTurns: willBeDone ? taskType.maxDailyTurns : 0,
          maxTurns: taskType.maxDailyTurns,
          coinsEarned: willBeDone ? taskType.defaultCoins : 0,
          isDone: willBeDone,
          completedAt: willBeDone ? nowIso : null,
        }

    const optimisticTx: CoinTransaction = {
      id: genLocalId('tx'),
      userId: user.id,
      accountId,
      type: willBeDone ? 'earn' : 'adjust',
      amount: actualBalanceDelta,
      balanceAfter: nextBalance,
      source: taskType.key,
      note: willBeDone ? `Daily ${taskType.label}` : `Undo ${taskType.label}`,
      createdAt: nowIso,
    }

    set({
      todayDateKey: todayKey,
      prevStreakByAccountId: nextPrevMap,
      accounts: state.accounts.map((a) =>
        a.id === accountId
          ? {
              ...a,
              coinBalance: nextBalance,
              checkinStreak: nextStreak,
              lastCheckinDate: nextLastCheckinDate,
              updatedAt: nowIso,
            }
          : a,
      ),
      dailyLogs: existingLog
        ? state.dailyLogs.map((l) => (l.id === existingLog.id ? optimisticLog : l))
        : [...state.dailyLogs, optimisticLog],
      transactions: [optimisticTx, ...state.transactions],
      lastSyncedAt: nowIso,
    })

    if (state.isDemoMode) return

    try {
      const { data: upsertedLog, error: logErr } = await supabase
        .from('daily_task_logs')
        .upsert(
          {
            user_id: user.id,
            account_id: accountId,
            task_type_id: taskTypeId,
            date_key: todayKey,
            completed_turns: optimisticLog.completedTurns,
            max_turns: taskType.maxDailyTurns,
            coins_earned: optimisticLog.coinsEarned,
            is_done: willBeDone,
            completed_at: optimisticLog.completedAt,
          },
          { onConflict: 'account_id,task_type_id,date_key' },
        )
        .select('*')
        .single()

      if (logErr) throw logErr

      const { error: accErr } = await supabase
        .from('shopee_accounts')
        .update({
          coin_balance: nextBalance,
          checkin_streak: nextStreak,
          last_checkin_date: nextLastCheckinDate ?? null,
          updated_at: nowIso,
        })
        .eq('id', accountId)
        .eq('user_id', user.id)

      if (accErr) throw accErr

      const { data: insertedTx, error: txErr } = await supabase
        .from('coin_transactions')
        .insert({
          user_id: user.id,
          account_id: accountId,
          type: optimisticTx.type,
          amount: actualBalanceDelta,
          balance_after: nextBalance,
          source: taskType.key,
          note: optimisticTx.note,
        })
        .select('*')
        .single()

      if (txErr) throw txErr

      set((s) => ({
        dailyLogs: s.dailyLogs.map((l) =>
          l.accountId === accountId && l.taskTypeId === taskTypeId && l.dateKey === todayKey
            ? mapDailyLogFromDb(upsertedLog as DbDailyTaskLog)
            : l,
        ),
        transactions: s.transactions.map((tx) =>
          tx.id === optimisticTx.id ? mapTransactionFromDb(insertedTx as DbCoinTransaction) : tx,
        ),
        lastSyncedAt: new Date().toISOString(),
      }))
    } catch (err) {
      set({
        accounts: prevAccounts,
        dailyLogs: prevLogs,
        transactions: prevTransactions,
        prevStreakByAccountId: prevStreakSnapshot,
      })
      const msg = err instanceof Error ? err.message : 'Connection error.'
      get().pushToast('error', `Could not save action (${msg}) — reverted.`)
    }
  },

  completeAllTasksForAccount: async (accountId) => {
    await get().completeAllTasksForGroup([accountId])
  },

  completeAllTasksForGroup: async (accountIds) => {
    const state = get()
    const user = state.user
    if (!user || accountIds.length === 0) return

    const todayKey = getVietnamDateKey()
    const yesterdayKey = getYesterdayVietnamDateKey()
    const nowIso = new Date().toISOString()
    const activeTasks = state.taskTypes.filter((t) => t.isActive)
    if (activeTasks.length === 0) return

    const targetIds = new Set(accountIds)
    const prevAccounts = state.accounts
    const prevLogs = state.dailyLogs
    const prevTransactions = state.transactions
    const prevStreakSnapshot = state.prevStreakByAccountId

    const logsToUpsert: Array<{
      user_id: string
      account_id: string
      task_type_id: string
      date_key: string
      completed_turns: number
      max_turns: number
      coins_earned: number
      is_done: boolean
      completed_at: string
    }> = []

    const accountUpdates: Array<{
      id: string
      coin_balance: number
      checkin_streak: number
      last_checkin_date: string | null | undefined
    }> = []

    const txToInsert: Array<{
      user_id: string
      account_id: string
      type: 'earn'
      amount: number
      balance_after: number
      source: string
      note: string
    }> = []

    const nextPrevMap = { ...state.prevStreakByAccountId }
    const updatedAccountsMap = new Map<string, ShopeeAccount>()
    const newLogsList = [...state.dailyLogs]
    const newTxList: CoinTransaction[] = []

    for (const acc of state.accounts) {
      if (!targetIds.has(acc.id)) continue
      if (accountIds.length > 1 && (acc.status === 'paused' || acc.status === 'banned')) {
        continue
      }

      let accCoinsAdded = 0
      let accStreak = acc.checkinStreak
      let accLastCheckin = acc.lastCheckinDate

      for (const task of activeTasks) {
        const existingIdx = newLogsList.findIndex(
          (l) => l.accountId === acc.id && l.taskTypeId === task.id && l.dateKey === todayKey,
        )
        const existing = existingIdx >= 0 ? newLogsList[existingIdx] : undefined
        if (existing?.isDone) continue

        const coinsEarned = task.defaultCoins
        accCoinsAdded += coinsEarned

        if (task.key === 'checkin') {
          nextPrevMap[acc.id] = {
            streak: acc.checkinStreak,
            lastCheckinDate: acc.lastCheckinDate,
          }
          if (acc.lastCheckinDate === yesterdayKey) {
            accStreak = acc.checkinStreak + 1
          } else if (acc.lastCheckinDate === todayKey) {
            accStreak = acc.checkinStreak
          } else {
            accStreak = 1
          }
          accLastCheckin = todayKey
        }

        const optLog: DailyTaskLog = {
          id: existing?.id ?? genLocalId('log'),
          userId: user.id,
          accountId: acc.id,
          taskTypeId: task.id,
          dateKey: todayKey,
          completedTurns: task.maxDailyTurns,
          maxTurns: task.maxDailyTurns,
          coinsEarned,
          isDone: true,
          completedAt: nowIso,
        }

        if (existingIdx >= 0) {
          newLogsList[existingIdx] = optLog
        } else {
          newLogsList.push(optLog)
        }

        logsToUpsert.push({
          user_id: user.id,
          account_id: acc.id,
          task_type_id: task.id,
          date_key: todayKey,
          completed_turns: task.maxDailyTurns,
          max_turns: task.maxDailyTurns,
          coins_earned: coinsEarned,
          is_done: true,
          completed_at: nowIso,
        })

        const runningBalance = acc.coinBalance + accCoinsAdded
        txToInsert.push({
          user_id: user.id,
          account_id: acc.id,
          type: 'earn',
          amount: coinsEarned,
          balance_after: runningBalance,
          source: task.key,
          note: `Completed ${task.label}`,
        })

        newTxList.push({
          id: genLocalId('tx'),
          userId: user.id,
          accountId: acc.id,
          type: 'earn',
          amount: coinsEarned,
          balanceAfter: runningBalance,
          source: task.key,
          note: `Completed ${task.label}`,
          createdAt: nowIso,
        })
      }

      if (accCoinsAdded > 0) {
        const nextBalance = acc.coinBalance + accCoinsAdded
        updatedAccountsMap.set(acc.id, {
          ...acc,
          coinBalance: nextBalance,
          checkinStreak: accStreak,
          lastCheckinDate: accLastCheckin,
          updatedAt: nowIso,
        })
        accountUpdates.push({
          id: acc.id,
          coin_balance: nextBalance,
          checkin_streak: accStreak,
          last_checkin_date: accLastCheckin,
        })
      }
    }

    if (logsToUpsert.length === 0) return

    set({
      todayDateKey: todayKey,
      prevStreakByAccountId: nextPrevMap,
      accounts: state.accounts.map((a) => updatedAccountsMap.get(a.id) ?? a),
      dailyLogs: newLogsList,
      transactions: [...newTxList, ...state.transactions],
      lastSyncedAt: nowIso,
    })

    if (state.isDemoMode) return

    try {
      const { data: upsertedLogs, error: logErr } = await supabase
        .from('daily_task_logs')
        .upsert(logsToUpsert, { onConflict: 'account_id,task_type_id,date_key' })
        .select('*')

      if (logErr) throw logErr

      await Promise.all(
        accountUpdates.map(async (u) => {
          const { error } = await supabase
            .from('shopee_accounts')
            .update({
              coin_balance: u.coin_balance,
              checkin_streak: u.checkin_streak,
              last_checkin_date: u.last_checkin_date ?? null,
              updated_at: nowIso,
            })
            .eq('id', u.id)
            .eq('user_id', user.id)
          if (error) throw error
        }),
      )

      const { error: txErr } = await supabase.from('coin_transactions').insert(txToInsert)
      if (txErr) throw txErr

      if (upsertedLogs) {
        const serverMap = new Map(
          (upsertedLogs as DbDailyTaskLog[]).map((r) => [
            `${r.account_id}::${r.task_type_id}::${r.date_key}`,
            mapDailyLogFromDb(r),
          ]),
        )
        set((s) => ({
          dailyLogs: s.dailyLogs.map((l) => serverMap.get(`${l.accountId}::${l.taskTypeId}::${l.dateKey}`) ?? l),
          lastSyncedAt: new Date().toISOString(),
        }))
      }
    } catch (err) {
      set({
        accounts: prevAccounts,
        dailyLogs: prevLogs,
        transactions: prevTransactions,
        prevStreakByAccountId: prevStreakSnapshot,
      })
      const msg = err instanceof Error ? err.message : 'Connection error.'
      get().pushToast('error', `Could not complete batch (${msg}).`)
    }
  },

  createPhone: async (input) => {
    const user = get().user
    if (!user) return null
    const cleanName = input.name.trim()
    if (!cleanName) {
      get().pushToast('error', 'Please enter a phone name.')
      return null
    }
    const dup = get().phones.some((p) => p.name.trim().toLowerCase() === cleanName.toLowerCase())
    if (dup) {
      get().pushToast('error', `Phone "${cleanName}" already exists.`)
      return null
    }

    const nowIso = new Date().toISOString()
    const created: PhoneDevice = {
      id: genLocalId('phone'),
      userId: user.id,
      name: cleanName,
      model: input.model?.trim() || null,
      simInfo: input.simInfo?.trim() || null,
      status: input.status ?? 'active',
      notes: input.notes?.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
    set((s) => ({ phones: [...s.phones, created], lastSyncedAt: nowIso }))
    get().pushToast('success', `Added phone "${created.name}"`)
    return created
  },

  updatePhone: async (id, patch) => {
    const state = get()
    const existing = state.phones.find((p) => p.id === id)
    if (!existing) return false

    const nextName = patch.name !== undefined ? patch.name.trim() : existing.name
    if (!nextName) {
      get().pushToast('error', 'Phone name cannot be empty.')
      return false
    }
    const dup = state.phones.some(
      (p) => p.id !== id && p.name.trim().toLowerCase() === nextName.toLowerCase(),
    )
    if (dup) {
      get().pushToast('error', `Phone "${nextName}" already exists.`)
      return false
    }

    const nowIso = new Date().toISOString()
    const oldName = existing.name
    const nameChanged = oldName !== nextName

    set((s) => ({
      phones: s.phones.map((p) =>
        p.id === id
          ? {
              ...p,
              name: nextName,
              model: patch.model !== undefined ? patch.model?.trim() || null : p.model,
              simInfo: patch.simInfo !== undefined ? patch.simInfo?.trim() || null : p.simInfo,
              status: patch.status !== undefined ? patch.status : p.status,
              notes: patch.notes !== undefined ? patch.notes?.trim() || null : p.notes,
              updatedAt: nowIso,
            }
          : p,
      ),
      accounts: nameChanged
        ? s.accounts.map((a) =>
            a.deviceName?.trim() === oldName ? { ...a, deviceName: nextName, updatedAt: nowIso } : a,
          )
        : s.accounts,
      lastSyncedAt: nowIso,
    }))

    if (!state.isDemoMode && state.user && nameChanged) {
      const affectedIds = state.accounts
        .filter((a) => a.deviceName?.trim() === oldName)
        .map((a) => a.id)
      if (affectedIds.length > 0) {
        await supabase
          .from('shopee_accounts')
          .update({ device_name: nextName, updated_at: nowIso })
          .in('id', affectedIds)
          .eq('user_id', state.user.id)
      }
    }

    get().pushToast('success', `Updated phone "${nextName}"`)
    return true
  },

  deletePhone: async (id) => {
    const state = get()
    const existing = state.phones.find((p) => p.id === id)
    if (!existing) return false

    const nowIso = new Date().toISOString()
    const phoneName = existing.name

    set((s) => ({
      phones: s.phones.filter((p) => p.id !== id),
      accounts: s.accounts.map((a) =>
        a.deviceName?.trim() === phoneName ? { ...a, deviceName: null, updatedAt: nowIso } : a,
      ),
      lastSyncedAt: nowIso,
    }))

    if (!state.isDemoMode && state.user) {
      const affectedIds = state.accounts
        .filter((a) => a.deviceName?.trim() === phoneName)
        .map((a) => a.id)
      if (affectedIds.length > 0) {
        await supabase
          .from('shopee_accounts')
          .update({ device_name: null, updated_at: nowIso })
          .in('id', affectedIds)
          .eq('user_id', state.user.id)
      }
    }

    get().pushToast('info', `Removed phone "${phoneName}". Stored accounts were unassigned.`)
    return true
  },

  createAccount: async (input) => {
    const user = get().user
    if (!user) return null
    const maxSort = get().accounts.reduce((m, a) => Math.max(m, a.sortOrder), 0)
    const nowIso = new Date().toISOString()
    const cleanGmail = input.gmail?.trim() || null
    const cleanDevice = input.deviceName?.trim() || null

    if (get().isDemoMode) {
      const created: ShopeeAccount = {
        id: genLocalId('acc'),
        userId: user.id,
        name: input.name.trim(),
        gmail: cleanGmail,
        username: input.username?.trim() || null,
        phoneLast4: input.phoneLast4?.trim() || null,
        deviceName: cleanDevice,
        tags: input.tags ?? [],
        status: input.status ?? 'active',
        coinBalance: Math.max(0, input.coinBalance ?? 0),
        withdrawnCoins: Math.max(0, input.withdrawnCoins ?? 0),
        withdrawnExpiringDate: input.withdrawnExpiringDate || null,
        voucherUsed: Boolean(input.voucherUsed),
        lastVoucherUsedAt: input.lastVoucherUsedAt ?? null,
        monthlyCoinLimitMonth: input.monthlyCoinLimitMonth ?? null,
        expiringCoins: Math.max(0, input.expiringCoins ?? 0),
        expiringDate: input.expiringDate || null,
        checkinStreak: Math.max(0, input.checkinStreak ?? 0),
        lastCheckinDate: input.lastCheckinDate || null,
        notes: input.notes?.trim() || null,
        sortOrder: input.sortOrder ?? maxSort + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      }
      set((s) => {
        const nextAccounts = [...s.accounts, created]
        return {
          phones: syncPhonesFromAccounts(s.phones, nextAccounts, user.id),
          accounts: nextAccounts,
          lastSyncedAt: nowIso,
        }
      })
      get().pushToast('success', `Added account "${created.name}"`)
      return created
    }

    const { data, error } = await supabase
      .from('shopee_accounts')
      .insert({
        user_id: user.id,
        name: input.name.trim(),
        username: input.username?.trim() || null,
        phone_last4: input.phoneLast4?.trim() || null,
        device_name: cleanDevice,
        tags: input.tags ?? [],
        status: input.status ?? 'active',
        coin_balance: Math.max(0, input.coinBalance ?? 0),
        expiring_coins: Math.max(0, input.expiringCoins ?? 0),
        expiring_date: input.expiringDate || null,
        checkin_streak: Math.max(0, input.checkinStreak ?? 0),
        last_checkin_date: input.lastCheckinDate || null,
        notes: input.notes?.trim() || null,
        sort_order: input.sortOrder ?? maxSort + 1,
      })
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to add account: ${error.message}`)
      return null
    }

    const mapped: ShopeeAccount = {
      ...mapAccountFromDb(data as DbShopeeAccount),
      gmail: cleanGmail ?? mapAccountFromDb(data as DbShopeeAccount).gmail ?? null,
    }
    set((s) => {
      const nextAccounts = [...s.accounts, mapped]
      return {
        phones: syncPhonesFromAccounts(s.phones, nextAccounts, user.id),
        accounts: nextAccounts,
        lastSyncedAt: new Date().toISOString(),
      }
    })
    get().pushToast('success', `Added account "${mapped.name}"`)
    return mapped
  },

  updateAccount: async (id, input) => {
    const user = get().user
    if (!user) return false

    if (get().isDemoMode) {
      const nowIso = new Date().toISOString()
      set((s) => {
        const nextAccounts = s.accounts.map((a) =>
          a.id === id
            ? {
                ...a,
                name: input.name !== undefined ? input.name.trim() : a.name,
                gmail: input.gmail !== undefined ? input.gmail?.trim() || null : a.gmail,
                username: input.username !== undefined ? input.username?.trim() || null : a.username,
                phoneLast4: input.phoneLast4 !== undefined ? input.phoneLast4?.trim() || null : a.phoneLast4,
                deviceName: input.deviceName !== undefined ? input.deviceName?.trim() || null : a.deviceName,
                tags: input.tags !== undefined ? input.tags : a.tags,
                status: input.status !== undefined ? input.status : a.status,
                coinBalance: input.coinBalance !== undefined ? Math.max(0, input.coinBalance) : a.coinBalance,
                withdrawnCoins:
                  input.withdrawnCoins !== undefined ? Math.max(0, input.withdrawnCoins) : a.withdrawnCoins,
                withdrawnExpiringDate:
                  input.withdrawnExpiringDate !== undefined
                    ? input.withdrawnExpiringDate || null
                    : a.withdrawnExpiringDate,
                voucherUsed: input.voucherUsed !== undefined ? input.voucherUsed : a.voucherUsed,
                lastVoucherUsedAt:
                  input.lastVoucherUsedAt !== undefined ? input.lastVoucherUsedAt : a.lastVoucherUsedAt,
                monthlyCoinLimitMonth:
                  input.monthlyCoinLimitMonth !== undefined
                    ? input.monthlyCoinLimitMonth
                    : a.monthlyCoinLimitMonth,
                expiringCoins:
                  input.expiringCoins !== undefined ? Math.max(0, input.expiringCoins ?? 0) : a.expiringCoins,
                expiringDate: input.expiringDate !== undefined ? input.expiringDate || null : a.expiringDate,
                checkinStreak: input.checkinStreak !== undefined ? Math.max(0, input.checkinStreak) : a.checkinStreak,
                lastCheckinDate:
                  input.lastCheckinDate !== undefined ? input.lastCheckinDate || null : a.lastCheckinDate,
                notes: input.notes !== undefined ? input.notes?.trim() || null : a.notes,
                updatedAt: nowIso,
              }
            : a,
        )
        return {
          phones: syncPhonesFromAccounts(s.phones, nextAccounts, user.id),
          accounts: nextAccounts,
          lastSyncedAt: nowIso,
        }
      })
      return true
    }

    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (input.name !== undefined) payload.name = input.name.trim()
    if (input.username !== undefined) payload.username = input.username?.trim() || null
    if (input.phoneLast4 !== undefined) payload.phone_last4 = input.phoneLast4?.trim() || null
    if (input.deviceName !== undefined) payload.device_name = input.deviceName?.trim() || null
    if (input.tags !== undefined) payload.tags = input.tags
    if (input.status !== undefined) payload.status = input.status
    if (input.coinBalance !== undefined) payload.coin_balance = Math.max(0, input.coinBalance)
    if (input.expiringCoins !== undefined) payload.expiring_coins = Math.max(0, input.expiringCoins ?? 0)
    if (input.expiringDate !== undefined) payload.expiring_date = input.expiringDate || null
    if (input.checkinStreak !== undefined) payload.checkin_streak = Math.max(0, input.checkinStreak)
    if (input.lastCheckinDate !== undefined) payload.last_checkin_date = input.lastCheckinDate || null
    if (input.notes !== undefined) payload.notes = input.notes?.trim() || null

    const { data, error } = await supabase
      .from('shopee_accounts')
      .update(payload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to update account: ${error.message}`)
      return false
    }

    const baseMapped = mapAccountFromDb(data as DbShopeeAccount)
    const mapped: ShopeeAccount = {
      ...baseMapped,
      gmail: input.gmail !== undefined ? input.gmail?.trim() || null : baseMapped.gmail,
    }
    set((s) => {
      const nextAccounts = s.accounts.map((a) => (a.id === id ? mapped : a))
      return {
        phones: syncPhonesFromAccounts(s.phones, nextAccounts, user.id),
        accounts: nextAccounts,
        lastSyncedAt: new Date().toISOString(),
      }
    })
    return true
  },

  deleteAccount: async (id) => {
    const user = get().user
    if (!user) return false

    const prev = get().accounts
    set((s) => ({
      accounts: s.accounts.filter((a) => a.id !== id),
      vouchers: s.vouchers.filter((v) => v.accountId !== id),
      selectedDrawerAccountId: s.selectedDrawerAccountId === id ? null : s.selectedDrawerAccountId,
    }))

    if (get().isDemoMode) {
      get().pushToast('info', 'Account deleted.')
      return true
    }

    const { error } = await supabase
      .from('shopee_accounts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      set({ accounts: prev })
      get().pushToast('error', `Failed to delete account: ${error.message}`)
      return false
    }

    get().pushToast('info', 'Account deleted.')
    return true
  },

  bulkCreateAccounts: async (rows) => {
    const user = get().user
    if (!user || rows.length === 0) return 0

    const maxSort = get().accounts.reduce((m, a) => Math.max(m, a.sortOrder), 0)
    const nowIso = new Date().toISOString()

    if (get().isDemoMode) {
      const created: ShopeeAccount[] = rows.map((r, i) => ({
        id: genLocalId(`acc-${i}`),
        userId: user.id,
        name: r.name,
        gmail: r.gmail ?? null,
        username: r.username,
        phoneLast4: r.phoneLast4,
        deviceName: r.deviceName,
        tags: r.tags,
        status: r.status,
        coinBalance: r.coinBalance,
        withdrawnCoins: 0,
        withdrawnExpiringDate: null,
        voucherUsed: false,
        lastVoucherUsedAt: null,
        monthlyCoinLimitMonth: null,
        expiringCoins: 0,
        expiringDate: null,
        checkinStreak: 0,
        lastCheckinDate: null,
        notes: r.notes,
        sortOrder: maxSort + i + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      }))
      set((s) => {
        const nextAccounts = [...s.accounts, ...created]
        return {
          phones: syncPhonesFromAccounts(s.phones, nextAccounts, user.id),
          accounts: nextAccounts,
          lastSyncedAt: nowIso,
        }
      })
      get().pushToast('success', `Imported ${created.length} accounts successfully!`)
      return created.length
    }

    const inserts = rows.map((r, i) => ({
      user_id: user.id,
      name: r.name,
      username: r.username,
      phone_last4: r.phoneLast4,
      device_name: r.deviceName,
      tags: r.tags,
      status: r.status,
      coin_balance: r.coinBalance,
      expiring_coins: 0,
      checkin_streak: 0,
      notes: r.notes,
      sort_order: maxSort + i + 1,
    }))

    const { data, error } = await supabase.from('shopee_accounts').insert(inserts).select('*')
    if (error) {
      get().pushToast('error', `Bulk import failed: ${error.message}`)
      return 0
    }

    const created = ((data ?? []) as DbShopeeAccount[]).map((row, idx) => ({
      ...mapAccountFromDb(row),
      gmail: rows[idx]?.gmail ?? null,
    }))
    set((s) => {
      const nextAccounts = [...s.accounts, ...created]
      return {
        phones: syncPhonesFromAccounts(s.phones, nextAccounts, user.id),
        accounts: nextAccounts,
        lastSyncedAt: new Date().toISOString(),
      }
    })
    get().pushToast('success', `Imported ${created.length} accounts successfully!`)
    return created.length
  },

  bulkUpdateAccounts: async (ids, patch) => {
    const user = get().user
    if (!user || ids.length === 0) return false

    const idSet = new Set(ids)
    const nowIso = new Date().toISOString()

    if (get().isDemoMode) {
      set((s) => ({
        accounts: s.accounts.map((acc) => {
          if (!idSet.has(acc.id)) return acc
          const nextTags =
            patch.addTag && !acc.tags.includes(patch.addTag.trim())
              ? [...acc.tags, patch.addTag.trim()]
              : acc.tags
          return {
            ...acc,
            status: patch.status ?? acc.status,
            tags: nextTags,
            deviceName: patch.deviceName !== undefined ? patch.deviceName || null : acc.deviceName,
            updatedAt: nowIso,
          }
        }),
        lastSyncedAt: nowIso,
      }))
      get().pushToast('success', `Updated ${ids.length} accounts.`)
      return true
    }

    try {
      await Promise.all(
        get()
          .accounts.filter((a) => idSet.has(a.id))
          .map(async (acc) => {
            const nextTags =
              patch.addTag && !acc.tags.includes(patch.addTag.trim())
                ? [...acc.tags, patch.addTag.trim()]
                : acc.tags
            const updateObj: Record<string, unknown> = { updated_at: nowIso }
            if (patch.status) updateObj.status = patch.status
            if (patch.addTag) updateObj.tags = nextTags
            if (patch.deviceName !== undefined) updateObj.device_name = patch.deviceName || null

            const { error } = await supabase
              .from('shopee_accounts')
              .update(updateObj)
              .eq('id', acc.id)
              .eq('user_id', user.id)
            if (error) throw error
          }),
      )

      set((s) => ({
        accounts: s.accounts.map((acc) => {
          if (!idSet.has(acc.id)) return acc
          const nextTags =
            patch.addTag && !acc.tags.includes(patch.addTag.trim())
              ? [...acc.tags, patch.addTag.trim()]
              : acc.tags
          return {
            ...acc,
            status: patch.status ?? acc.status,
            tags: nextTags,
            deviceName: patch.deviceName !== undefined ? patch.deviceName || null : acc.deviceName,
            updatedAt: nowIso,
          }
        }),
        lastSyncedAt: nowIso,
      }))
      get().pushToast('success', `Updated ${ids.length} accounts.`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bulk update failed.'
      get().pushToast('error', msg)
      return false
    }
  },

  bulkDeleteAccounts: async (ids) => {
    const user = get().user
    if (!user || ids.length === 0) return false

    if (!get().isDemoMode) {
      const { error } = await supabase
        .from('shopee_accounts')
        .delete()
        .in('id', ids)
        .eq('user_id', user.id)

      if (error) {
        get().pushToast('error', `Bulk delete failed: ${error.message}`)
        return false
      }
    }

    const idSet = new Set(ids)
    set((s) => ({
      accounts: s.accounts.filter((a) => !idSet.has(a.id)),
      vouchers: s.vouchers.filter((v) => !idSet.has(v.accountId)),
      selectedDrawerAccountId:
        s.selectedDrawerAccountId && idSet.has(s.selectedDrawerAccountId)
          ? null
          : s.selectedDrawerAccountId,
    }))
    get().pushToast('info', `Deleted ${ids.length} accounts.`)
    return true
  },

  setAccountBalance: async (accountId, newBalance, note) => {
    const state = get()
    const user = state.user
    if (!user) return false

    const account = state.accounts.find((a) => a.id === accountId)
    if (!account) return false

    const clamped = Math.max(0, Math.round(newBalance))
    const delta = clamped - account.coinBalance
    if (delta === 0) return true

    const nowIso = new Date().toISOString()
    const prevAccounts = state.accounts
    const prevTransactions = state.transactions

    const optTx: CoinTransaction = {
      id: genLocalId('adj'),
      userId: user.id,
      accountId,
      type: 'adjust',
      amount: delta,
      balanceAfter: clamped,
      source: 'manual',
      note: note ?? 'Direct balance adjustment',
      createdAt: nowIso,
    }

    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId ? { ...a, coinBalance: clamped, updatedAt: nowIso } : a,
      ),
      transactions: [optTx, ...state.transactions],
      lastSyncedAt: nowIso,
    })

    if (state.isDemoMode) return true

    try {
      const { error: accErr } = await supabase
        .from('shopee_accounts')
        .update({ coin_balance: clamped, updated_at: nowIso })
        .eq('id', accountId)
        .eq('user_id', user.id)
      if (accErr) throw accErr

      const { data: txData, error: txErr } = await supabase
        .from('coin_transactions')
        .insert({
          user_id: user.id,
          account_id: accountId,
          type: 'adjust',
          amount: delta,
          balance_after: clamped,
          source: 'manual',
          note: optTx.note,
        })
        .select('*')
        .single()
      if (txErr) throw txErr

      set((s) => ({
        transactions: s.transactions.map((t) =>
          t.id === optTx.id ? mapTransactionFromDb(txData as DbCoinTransaction) : t,
        ),
        lastSyncedAt: new Date().toISOString(),
      }))
      return true
    } catch (err) {
      set({ accounts: prevAccounts, transactions: prevTransactions })
      const msg = err instanceof Error ? err.message : 'Failed to update balance.'
      get().pushToast('error', msg)
      return false
    }
  },

  setAccountWithdrawnCoins: async (accountId, newWithdrawn, note) => {
    const state = get()
    const user = state.user
    if (!user) return false

    const account = state.accounts.find((a) => a.id === accountId)
    if (!account) return false

    const clamped = Math.max(0, Math.round(newWithdrawn))
    const delta = clamped - (account.withdrawnCoins ?? 0)
    if (delta === 0) return true

    const nowIso = new Date().toISOString()
    const optTx: CoinTransaction = {
      id: genLocalId('wdj'),
      userId: user.id,
      accountId,
      type: 'adjust',
      amount: delta,
      balanceAfter: account.coinBalance,
      source: 'withdraw',
      note: note ?? 'Updated withdrawn coins',
      createdAt: nowIso,
    }

    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId ? { ...a, withdrawnCoins: clamped, updatedAt: nowIso } : a,
      ),
      transactions: [optTx, ...state.transactions],
      lastSyncedAt: nowIso,
    })

    if (state.isDemoMode) return true

    try {
      await supabase.from('coin_transactions').insert({
        user_id: user.id,
        account_id: accountId,
        type: 'adjust',
        amount: delta,
        balance_after: account.coinBalance,
        source: 'withdraw',
        note: optTx.note,
      })
      return true
    } catch {
      return true
    }
  },

  setAccountWithdrawnExpiry: async (accountId, expiryDate) => {
    const state = get()
    const user = state.user
    if (!user) return false

    const account = state.accounts.find((a) => a.id === accountId)
    if (!account) return false

    const cleanDate = expiryDate?.trim() ? expiryDate.trim().slice(0, 10) : null
    const nowIso = new Date().toISOString()
    const prevAccounts = state.accounts

    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId
          ? { ...a, withdrawnExpiringDate: cleanDate, expiringDate: cleanDate, updatedAt: nowIso }
          : a,
      ),
      lastSyncedAt: nowIso,
    })

    get().pushToast(
      'success',
      cleanDate
        ? `Updated withdrawn coins expiry date for "${account.name}".`
        : `Cleared withdrawn coins expiry date for "${account.name}".`,
    )

    if (state.isDemoMode) return true

    try {
      const { error } = await supabase
        .from('shopee_accounts')
        .update({ expiring_date: cleanDate, updated_at: nowIso })
        .eq('id', accountId)
        .eq('user_id', user.id)
      if (error) throw error
      return true
    } catch (err) {
      set({ accounts: prevAccounts })
      const msg = err instanceof Error ? err.message : 'Failed to update expiry date.'
      get().pushToast('error', msg)
      return false
    }
  },

  withdrawAllCoins: async (accountId) => {
    const state = get()
    const user = state.user
    if (!user) return false

    const account = state.accounts.find((a) => a.id === accountId)
    if (!account || account.coinBalance <= 0) return false

    const amount = account.coinBalance
    const nextWithdrawn = (account.withdrawnCoins ?? 0) + amount
    const nowIso = new Date().toISOString()
    const prevAccounts = state.accounts
    const prevTransactions = state.transactions

    const wdTx: CoinTransaction = {
      id: genLocalId('wd'),
      userId: user.id,
      accountId,
      type: 'spend',
      amount: -amount,
      balanceAfter: 0,
      source: 'withdraw',
      note: 'Withdrew full balance',
      createdAt: nowIso,
    }

    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId
          ? { ...a, coinBalance: 0, withdrawnCoins: nextWithdrawn, updatedAt: nowIso }
          : a,
      ),
      transactions: [wdTx, ...state.transactions],
      lastSyncedAt: nowIso,
    })
    get().pushToast('success', `Withdrew ${amount.toLocaleString('en-US')} coins from ${account.name}.`)

    if (state.isDemoMode) return true

    try {
      const { error: accErr } = await supabase
        .from('shopee_accounts')
        .update({ coin_balance: 0, updated_at: nowIso })
        .eq('id', accountId)
        .eq('user_id', user.id)
      if (accErr) throw accErr

      await supabase.from('coin_transactions').insert({
        user_id: user.id,
        account_id: accountId,
        type: 'spend',
        amount: -amount,
        balance_after: 0,
        source: 'withdraw',
        note: wdTx.note,
      })
      return true
    } catch (err) {
      set({ accounts: prevAccounts, transactions: prevTransactions })
      const msg = err instanceof Error ? err.message : 'Failed to withdraw coins.'
      get().pushToast('error', msg)
      return false
    }
  },

  markAccountVoucherUsed: async (accountId) => {
    const state = get()
    const account = state.accounts.find((a) => a.id === accountId)
    if (!account) return false

    const nowIso = new Date().toISOString()
    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId
          ? { ...a, voucherUsed: true, lastVoucherUsedAt: nowIso, updatedAt: nowIso }
          : a,
      ),
      lastSyncedAt: nowIso,
    })
    get().pushToast('success', `Marked voucher used for "${account.name}".`)
    return true
  },

  resetAccountVoucherUsed: async (accountId) => {
    const state = get()
    const account = state.accounts.find((a) => a.id === accountId)
    if (!account) return false

    const nowIso = new Date().toISOString()
    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId
          ? { ...a, voucherUsed: false, lastVoucherUsedAt: null, updatedAt: nowIso }
          : a,
      ),
      lastSyncedAt: nowIso,
    })
    get().pushToast('info', `Unmarked voucher for "${account.name}".`)
    return true
  },

  bulkSetAccountVoucherUsed: async (accountIds, used) => {
    if (accountIds.length === 0) return false
    const idSet = new Set(accountIds)
    const nowIso = new Date().toISOString()
    set((s) => ({
      accounts: s.accounts.map((a) =>
        idSet.has(a.id)
          ? {
              ...a,
              voucherUsed: used,
              lastVoucherUsedAt: used ? nowIso : null,
              updatedAt: nowIso,
            }
          : a,
      ),
      lastSyncedAt: nowIso,
    }))
    get().pushToast(
      used ? 'success' : 'info',
      used
        ? `Marked voucher used for ${accountIds.length} accounts.`
        : `Reset voucher status for ${accountIds.length} accounts.`,
    )
    return true
  },

  setAccountMonthlyLimitReached: async (accountId, reached) => {
    const state = get()
    const account = state.accounts.find((a) => a.id === accountId)
    if (!account) return false

    const nowIso = new Date().toISOString()
    const monthKey = reached ? getVietnamMonthKey() : null
    set({
      accounts: state.accounts.map((a) =>
        a.id === accountId
          ? { ...a, monthlyCoinLimitMonth: monthKey, updatedAt: nowIso }
          : a,
      ),
      lastSyncedAt: nowIso,
    })
    get().pushToast(
      'info',
      reached
        ? `Marked monthly coin limit reached (${monthKey}) for "${account.name}".`
        : `Cleared monthly coin limit for "${account.name}".`,
    )
    return true
  },

  bulkSetAccountMonthlyLimit: async (accountIds, reached) => {
    if (accountIds.length === 0) return false
    const idSet = new Set(accountIds)
    const nowIso = new Date().toISOString()
    const monthKey = reached ? getVietnamMonthKey() : null
    set((s) => ({
      accounts: s.accounts.map((a) =>
        idSet.has(a.id)
          ? { ...a, monthlyCoinLimitMonth: monthKey, updatedAt: nowIso }
          : a,
      ),
      lastSyncedAt: nowIso,
    }))
    get().pushToast(
      'info',
      reached
        ? `Marked monthly coin limit reached (${monthKey}) for ${accountIds.length} accounts.`
        : `Cleared monthly coin limit for ${accountIds.length} accounts.`,
    )
    return true
  },

  fetchAccountTransactions: async (accountId) => {
    if (get().isDemoMode) {
      return get().transactions.filter((tx) => tx.accountId === accountId)
    }
    const user = get().user
    if (!user) return []
    const { data, error } = await supabase
      .from('coin_transactions')
      .select('*')
      .eq('user_id', user.id)
      .eq('account_id', accountId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error || !data) return []
    return (data as DbCoinTransaction[]).map(mapTransactionFromDb)
  },

  createVoucher: async (accountId, input) => {
    const user = get().user
    if (!user) return null
    const nowIso = new Date().toISOString()

    if (get().isDemoMode) {
      const created: Voucher = {
        id: genLocalId('v'),
        userId: user.id,
        accountId,
        title: input.title.trim(),
        code: input.code?.trim() || null,
        discountType: input.discountType,
        discountValue: Math.max(0, input.discountValue),
        maxDiscount: input.maxDiscount ?? null,
        minOrderValue: Math.max(0, input.minOrderValue),
        status: input.status ?? 'available',
        expiresAt: input.expiresAt || null,
        usedAt: null,
        notes: input.notes?.trim() || null,
        createdAt: nowIso,
      }
      set((s) => ({ vouchers: [created, ...s.vouchers], lastSyncedAt: nowIso }))
      get().pushToast('success', `Added voucher "${created.title}"`)
      return created
    }

    const { data, error } = await supabase
      .from('vouchers')
      .insert({
        user_id: user.id,
        account_id: accountId,
        title: input.title.trim(),
        code: input.code?.trim() || null,
        discount_type: input.discountType,
        discount_value: Math.max(0, input.discountValue),
        max_discount: input.maxDiscount ?? null,
        min_order_value: Math.max(0, input.minOrderValue),
        status: input.status ?? 'available',
        expires_at: input.expiresAt || null,
        notes: input.notes?.trim() || null,
      })
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to add voucher: ${error.message}`)
      return null
    }

    const mapped = mapVoucherFromDb(data as DbVoucher)
    set((s) => ({
      vouchers: [mapped, ...s.vouchers],
      lastSyncedAt: new Date().toISOString(),
    }))
    get().pushToast('success', `Added voucher "${mapped.title}"`)
    return mapped
  },

  bulkAssignVoucher: async (accountIds, input) => {
    const user = get().user
    if (!user || accountIds.length === 0) return 0
    const nowIso = new Date().toISOString()

    if (get().isDemoMode) {
      const created: Voucher[] = accountIds.map((accountId, idx) => ({
        id: genLocalId(`v-${idx}`),
        userId: user.id,
        accountId,
        title: input.title.trim(),
        code: input.code?.trim() || null,
        discountType: input.discountType,
        discountValue: Math.max(0, input.discountValue),
        maxDiscount: input.maxDiscount ?? null,
        minOrderValue: Math.max(0, input.minOrderValue),
        status: 'available',
        expiresAt: input.expiresAt || null,
        usedAt: null,
        notes: input.notes?.trim() || null,
        createdAt: nowIso,
      }))
      set((s) => ({ vouchers: [...created, ...s.vouchers], lastSyncedAt: nowIso }))
      get().pushToast('success', `Assigned "${input.title}" to ${created.length} accounts!`)
      return created.length
    }

    const inserts = accountIds.map((accountId) => ({
      user_id: user.id,
      account_id: accountId,
      title: input.title.trim(),
      code: input.code?.trim() || null,
      discount_type: input.discountType,
      discount_value: Math.max(0, input.discountValue),
      max_discount: input.maxDiscount ?? null,
      min_order_value: Math.max(0, input.minOrderValue),
      status: 'available',
      expires_at: input.expiresAt || null,
      notes: input.notes?.trim() || null,
    }))

    const { data, error } = await supabase.from('vouchers').insert(inserts).select('*')
    if (error) {
      get().pushToast('error', `Bulk voucher assignment failed: ${error.message}`)
      return 0
    }

    const created = ((data ?? []) as DbVoucher[]).map(mapVoucherFromDb)
    set((s) => ({
      vouchers: [...created, ...s.vouchers],
      lastSyncedAt: new Date().toISOString(),
    }))
    get().pushToast('success', `Assigned "${input.title}" to ${created.length} accounts!`)
    return created.length
  },

  updateVoucher: async (id, input) => {
    const user = get().user
    if (!user) return false

    if (get().isDemoMode) {
      set((s) => ({
        vouchers: s.vouchers.map((v) =>
          v.id === id
            ? {
                ...v,
                title: input.title !== undefined ? input.title.trim() : v.title,
                code: input.code !== undefined ? input.code?.trim() || null : v.code,
                discountType: input.discountType !== undefined ? input.discountType : v.discountType,
                discountValue:
                  input.discountValue !== undefined ? Math.max(0, input.discountValue) : v.discountValue,
                maxDiscount: input.maxDiscount !== undefined ? input.maxDiscount ?? null : v.maxDiscount,
                minOrderValue:
                  input.minOrderValue !== undefined ? Math.max(0, input.minOrderValue) : v.minOrderValue,
                status: input.status !== undefined ? input.status : v.status,
                expiresAt: input.expiresAt !== undefined ? input.expiresAt || null : v.expiresAt,
                notes: input.notes !== undefined ? input.notes?.trim() || null : v.notes,
              }
            : v,
        ),
        lastSyncedAt: new Date().toISOString(),
      }))
      return true
    }

    const payload: Record<string, unknown> = {}
    if (input.title !== undefined) payload.title = input.title.trim()
    if (input.code !== undefined) payload.code = input.code?.trim() || null
    if (input.discountType !== undefined) payload.discount_type = input.discountType
    if (input.discountValue !== undefined) payload.discount_value = Math.max(0, input.discountValue)
    if (input.maxDiscount !== undefined) payload.max_discount = input.maxDiscount ?? null
    if (input.minOrderValue !== undefined) payload.min_order_value = Math.max(0, input.minOrderValue)
    if (input.status !== undefined) payload.status = input.status
    if (input.expiresAt !== undefined) payload.expires_at = input.expiresAt || null
    if (input.notes !== undefined) payload.notes = input.notes?.trim() || null

    const { data, error } = await supabase
      .from('vouchers')
      .update(payload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to update voucher: ${error.message}`)
      return false
    }

    const mapped = mapVoucherFromDb(data as DbVoucher)
    set((s) => ({
      vouchers: s.vouchers.map((v) => (v.id === id ? mapped : v)),
      lastSyncedAt: new Date().toISOString(),
    }))
    return true
  },

  deleteVoucher: async (id) => {
    const user = get().user
    if (!user) return false

    const prev = get().vouchers
    set((s) => ({ vouchers: s.vouchers.filter((v) => v.id !== id) }))

    if (get().isDemoMode) {
      get().pushToast('info', 'Voucher deleted.')
      return true
    }

    const { error } = await supabase.from('vouchers').delete().eq('id', id).eq('user_id', user.id)
    if (error) {
      set({ vouchers: prev })
      get().pushToast('error', `Failed to delete voucher: ${error.message}`)
      return false
    }

    get().pushToast('info', 'Voucher deleted.')
    return true
  },

  markVoucherUsed: async (voucherId, coinsSpent = 0) => {
    const state = get()
    const user = state.user
    if (!user) return false

    const voucher = state.vouchers.find((v) => v.id === voucherId)
    if (!voucher) return false

    const account = state.accounts.find((a) => a.id === voucher.accountId)
    const nowIso = new Date().toISOString()
    const actualCoinsSpent =
      account && coinsSpent > 0 ? Math.min(account.coinBalance, Math.round(coinsSpent)) : 0
    const nextBalance = account ? Math.max(0, account.coinBalance - actualCoinsSpent) : 0

    const prevVouchers = state.vouchers
    const prevAccounts = state.accounts
    const prevTx = state.transactions

    const optTx: CoinTransaction | null =
      account && actualCoinsSpent > 0
        ? {
            id: genLocalId('spend'),
            userId: user.id,
            accountId: account.id,
            type: 'spend',
            amount: -actualCoinsSpent,
            balanceAfter: nextBalance,
            source: 'order',
            note: `Used voucher ${voucher.title}`,
            createdAt: nowIso,
          }
        : null

    set({
      vouchers: state.vouchers.map((v) =>
        v.id === voucherId ? { ...v, status: 'used', usedAt: nowIso } : v,
      ),
      accounts:
        account && actualCoinsSpent > 0
          ? state.accounts.map((a) =>
              a.id === account.id ? { ...a, coinBalance: nextBalance, updatedAt: nowIso } : a,
            )
          : state.accounts,
      transactions: optTx ? [optTx, ...state.transactions] : state.transactions,
      lastSyncedAt: nowIso,
    })

    if (state.isDemoMode) {
      get().pushToast(
        'success',
        actualCoinsSpent > 0
          ? `Marked voucher used & deducted ${actualCoinsSpent.toLocaleString('en-US')} coins.`
          : 'Voucher marked as used.',
      )
      return true
    }

    try {
      const { error: vErr } = await supabase
        .from('vouchers')
        .update({ status: 'used', used_at: nowIso })
        .eq('id', voucherId)
        .eq('user_id', user.id)
      if (vErr) throw vErr

      if (account && actualCoinsSpent > 0) {
        const { error: aErr } = await supabase
          .from('shopee_accounts')
          .update({ coin_balance: nextBalance, updated_at: nowIso })
          .eq('id', account.id)
          .eq('user_id', user.id)
        if (aErr) throw aErr

        const { data: txData, error: txErr } = await supabase
          .from('coin_transactions')
          .insert({
            user_id: user.id,
            account_id: account.id,
            type: 'spend',
            amount: -actualCoinsSpent,
            balance_after: nextBalance,
            source: 'order',
            note: `Used voucher ${voucher.title}`,
          })
          .select('*')
          .single()
        if (txErr) throw txErr

        if (optTx) {
          set((s) => ({
            transactions: s.transactions.map((t) =>
              t.id === optTx.id ? mapTransactionFromDb(txData as DbCoinTransaction) : t,
            ),
          }))
        }
      }

      get().pushToast(
        'success',
        actualCoinsSpent > 0
          ? `Marked voucher used & deducted ${actualCoinsSpent.toLocaleString('en-US')} coins.`
          : 'Voucher marked as used.',
      )
      return true
    } catch (err) {
      set({ vouchers: prevVouchers, accounts: prevAccounts, transactions: prevTx })
      const msg = err instanceof Error ? err.message : 'Failed to update voucher.'
      get().pushToast('error', msg)
      return false
    }
  },

  createVoucherPreset: async (input) => {
    const user = get().user
    if (!user) return null
    const nowIso = new Date().toISOString()

    if (get().isDemoMode) {
      const created: VoucherPreset = {
        id: genLocalId('preset'),
        userId: user.id,
        title: input.title.trim(),
        discountType: input.discountType,
        discountValue: Math.max(0, input.discountValue),
        maxDiscount: input.maxDiscount ?? null,
        minOrderValue: Math.max(0, input.minOrderValue),
        createdAt: nowIso,
      }
      set((s) => ({ voucherPresets: [...s.voucherPresets, created] }))
      get().pushToast('success', `Saved preset "${created.title}"`)
      return created
    }

    const { data, error } = await supabase
      .from('voucher_presets')
      .insert({
        user_id: user.id,
        title: input.title.trim(),
        discount_type: input.discountType,
        discount_value: Math.max(0, input.discountValue),
        max_discount: input.maxDiscount ?? null,
        min_order_value: Math.max(0, input.minOrderValue),
      })
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to save preset: ${error.message}`)
      return null
    }

    const mapped = mapVoucherPresetFromDb(data as DbVoucherPreset)
    set((s) => ({ voucherPresets: [...s.voucherPresets, mapped] }))
    get().pushToast('success', `Saved preset "${mapped.title}"`)
    return mapped
  },

  deleteVoucherPreset: async (id) => {
    const user = get().user
    if (!user) return false

    const prev = get().voucherPresets
    set((s) => ({ voucherPresets: s.voucherPresets.filter((p) => p.id !== id) }))

    if (get().isDemoMode) return true

    const { error } = await supabase
      .from('voucher_presets')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      set({ voucherPresets: prev })
      get().pushToast('error', `Failed to delete preset: ${error.message}`)
      return false
    }
    return true
  },

  updateTaskType: async (id, patch) => {
    const user = get().user
    if (!user) return false

    if (get().isDemoMode) {
      set((s) => ({
        taskTypes: s.taskTypes.map((t) =>
          t.id === id
            ? {
                ...t,
                label: patch.label !== undefined ? patch.label.trim() : t.label,
                defaultCoins:
                  patch.defaultCoins !== undefined ? Math.max(0, patch.defaultCoins) : t.defaultCoins,
                maxDailyTurns:
                  patch.maxDailyTurns !== undefined ? Math.max(1, patch.maxDailyTurns) : t.maxDailyTurns,
                isActive: patch.isActive !== undefined ? patch.isActive : t.isActive,
                icon: patch.icon !== undefined ? patch.icon : t.icon,
              }
            : t,
        ),
      }))
      get().pushToast('success', 'Saved coin source settings.')
      return true
    }

    const payload: Record<string, unknown> = {}
    if (patch.label !== undefined) payload.label = patch.label.trim()
    if (patch.defaultCoins !== undefined) payload.default_coins = Math.max(0, patch.defaultCoins)
    if (patch.maxDailyTurns !== undefined) payload.max_daily_turns = Math.max(1, patch.maxDailyTurns)
    if (patch.isActive !== undefined) payload.is_active = patch.isActive
    if (patch.icon !== undefined) payload.icon = patch.icon

    const { data, error } = await supabase
      .from('coin_task_types')
      .update(payload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to update coin source: ${error.message}`)
      return false
    }

    const mapped = mapTaskTypeFromDb(data as DbCoinTaskType)
    set((s) => ({
      taskTypes: s.taskTypes.map((t) => (t.id === id ? mapped : t)),
    }))
    get().pushToast('success', `Saved "${mapped.label}" settings`)
    return true
  },

  createTaskType: async (input) => {
    const user = get().user
    if (!user) return null
    const maxSort = get().taskTypes.reduce((m, t) => Math.max(m, t.sortOrder), 0)

    if (get().isDemoMode) {
      const created: CoinTaskType = {
        id: genLocalId('task'),
        userId: user.id,
        key: input.key.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
        label: input.label.trim(),
        icon: input.icon ?? 'coins',
        defaultCoins: Math.max(0, input.defaultCoins),
        maxDailyTurns: Math.max(1, input.maxDailyTurns ?? 1),
        isActive: input.isActive ?? true,
        sortOrder: input.sortOrder ?? maxSort + 1,
      }
      set((s) => ({ taskTypes: [...s.taskTypes, created] }))
      get().pushToast('success', `Added coin source "${created.label}"`)
      return created
    }

    const { data, error } = await supabase
      .from('coin_task_types')
      .insert({
        user_id: user.id,
        key: input.key.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
        label: input.label.trim(),
        icon: input.icon ?? 'coins',
        default_coins: Math.max(0, input.defaultCoins),
        max_daily_turns: Math.max(1, input.maxDailyTurns ?? 1),
        is_active: input.isActive ?? true,
        sort_order: input.sortOrder ?? maxSort + 1,
      })
      .select('*')
      .single()

    if (error) {
      get().pushToast('error', `Failed to create coin source: ${error.message}`)
      return null
    }

    const mapped = mapTaskTypeFromDb(data as DbCoinTaskType)
    set((s) => ({ taskTypes: [...s.taskTypes, mapped] }))
    get().pushToast('success', `Added coin source "${mapped.label}"`)
    return mapped
  },

  deleteTaskType: async (id) => {
    const user = get().user
    if (!user) return false

    if (!get().isDemoMode) {
      const { error } = await supabase
        .from('coin_task_types')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

      if (error) {
        get().pushToast('error', `Failed to delete coin source: ${error.message}`)
        return false
      }
    }

    set((s) => ({ taskTypes: s.taskTypes.filter((t) => t.id !== id) }))
    get().pushToast('info', 'Coin source deleted.')
    return true
  },

  createCustomerGroup: async (input) => {
    const user = get().user
    if (!user) return null
    const cleanName = input.name.trim()
    if (!cleanName) {
      get().pushToast('error', 'Please enter a customer name.')
      return null
    }
    const dup = get().customerGroups.some(
      (g) => g.name.trim().toLowerCase() === cleanName.toLowerCase(),
    )
    if (dup) {
      get().pushToast('error', `Customer "${cleanName}" already exists.`)
      return null
    }

    const nowIso = new Date().toISOString()
    const created: CustomerGroup = {
      id: genLocalId('cg'),
      userId: user.id,
      name: cleanName,
      phone: input.phone?.trim() || null,
      notes: input.notes?.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
    set((s) => ({ customerGroups: [...s.customerGroups, created], lastSyncedAt: nowIso }))
    get().pushToast('success', `Added customer "${created.name}"`)
    return created
  },

  updateCustomerGroup: async (id, patch) => {
    const existing = get().customerGroups.find((g) => g.id === id)
    if (!existing) return false

    const nextName = patch.name !== undefined ? patch.name.trim() : existing.name
    if (!nextName) {
      get().pushToast('error', 'Customer name cannot be empty.')
      return false
    }
    const dup = get().customerGroups.some(
      (g) => g.id !== id && g.name.trim().toLowerCase() === nextName.toLowerCase(),
    )
    if (dup) {
      get().pushToast('error', `Customer "${nextName}" already exists.`)
      return false
    }

    const nowIso = new Date().toISOString()
    set((s) => ({
      customerGroups: s.customerGroups.map((g) =>
        g.id === id
          ? {
              ...g,
              name: nextName,
              phone: patch.phone !== undefined ? patch.phone?.trim() || null : g.phone,
              notes: patch.notes !== undefined ? patch.notes?.trim() || null : g.notes,
              updatedAt: nowIso,
            }
          : g,
      ),
      lastSyncedAt: nowIso,
    }))
    get().pushToast('success', `Updated customer "${nextName}"`)
    return true
  },

  deleteCustomerGroup: async (id) => {
    const existing = get().customerGroups.find((g) => g.id === id)
    if (!existing) return false
    const nowIso = new Date().toISOString()
    set((s) => ({
      customerGroups: s.customerGroups.filter((g) => g.id !== id),
      savedProducts: s.savedProducts.filter((p) => p.customerGroupId !== id),
      lastSyncedAt: nowIso,
    }))
    get().pushToast('info', `Removed customer "${existing.name}" and their saved items.`)
    return true
  },

  createSavedProduct: async (input) => {
    const user = get().user
    if (!user) return null
    const cleanTitle = input.title.trim()
    if (!cleanTitle) {
      get().pushToast('error', 'Please enter a product name.')
      return null
    }
    const nowIso = new Date().toISOString()
    const created: SavedProduct = {
      id: genLocalId('prod'),
      userId: user.id,
      customerGroupId: input.customerGroupId,
      title: cleanTitle,
      productUrl: input.productUrl?.trim() || null,
      qrImageUrl: input.qrImageUrl?.trim() || null,
      price: input.price !== undefined && input.price !== null ? Math.max(0, input.price) : null,
      quantity: Math.max(1, Math.round(input.quantity ?? 1)),
      status: input.status ?? 'pending',
      notes: input.notes?.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
    set((s) => ({ savedProducts: [created, ...s.savedProducts], lastSyncedAt: nowIso }))
    get().pushToast('success', `Saved "${created.title}"`)
    return created
  },

  updateSavedProduct: async (id, patch) => {
    const existing = get().savedProducts.find((p) => p.id === id)
    if (!existing) return false
    const nowIso = new Date().toISOString()
    set((s) => ({
      savedProducts: s.savedProducts.map((p) =>
        p.id === id
          ? {
              ...p,
              customerGroupId:
                patch.customerGroupId !== undefined ? patch.customerGroupId : p.customerGroupId,
              title: patch.title !== undefined ? patch.title.trim() || p.title : p.title,
              productUrl:
                patch.productUrl !== undefined ? patch.productUrl?.trim() || null : p.productUrl,
              qrImageUrl:
                patch.qrImageUrl !== undefined ? patch.qrImageUrl?.trim() || null : p.qrImageUrl,
              price:
                patch.price !== undefined
                  ? patch.price !== null
                    ? Math.max(0, patch.price)
                    : null
                  : p.price,
              quantity:
                patch.quantity !== undefined ? Math.max(1, Math.round(patch.quantity)) : p.quantity,
              status: patch.status !== undefined ? patch.status : p.status,
              notes: patch.notes !== undefined ? patch.notes?.trim() || null : p.notes,
              updatedAt: nowIso,
            }
          : p,
      ),
      lastSyncedAt: nowIso,
    }))
    get().pushToast('success', 'Updated saved product.')
    return true
  },

  deleteSavedProduct: async (id) => {
    set((s) => ({ savedProducts: s.savedProducts.filter((p) => p.id !== id) }))
    get().pushToast('info', 'Removed saved product.')
    return true
  },

  toggleSavedProductStatus: async (id) => {
    const existing = get().savedProducts.find((p) => p.id === id)
    if (!existing) return false
    const nextStatus = existing.status === 'ordered' ? 'pending' : 'ordered'
    const nowIso = new Date().toISOString()
    set((s) => ({
      savedProducts: s.savedProducts.map((p) =>
        p.id === id ? { ...p, status: nextStatus, updatedAt: nowIso } : p,
      ),
      lastSyncedAt: nowIso,
    }))
    get().pushToast(
      nextStatus === 'ordered' ? 'success' : 'info',
      nextStatus === 'ordered'
        ? `Marked "${existing.title}" as Ordered.`
        : `Moved "${existing.title}" back to Pending.`,
    )
    return true
  },

  exportBackupJson: () => {
    const state = get()
    return {
      version: 3,
      exportedAt: new Date().toISOString(),
      phones: state.phones,
      accounts: state.accounts,
      taskTypes: state.taskTypes,
      vouchers: state.vouchers,
      voucherPresets: state.voucherPresets,
      customerGroups: state.customerGroups,
      savedProducts: state.savedProducts,
    }
  },

  importBackupJson: async (rawJson) => {
    const user = get().user
    if (!user) throw new Error('Not signed in.')

    const parsed = JSON.parse(rawJson) as Partial<BackupPayload>
    if (!Array.isArray(parsed.accounts)) {
      throw new Error('Invalid JSON backup file (missing accounts array).')
    }

    let createdAccCount = 0
    let createdVoucherCount = 0
    let createdPresetCount = 0

    const idMap = new Map<string, string>()

    if (get().isDemoMode) {
      const nowIso = new Date().toISOString()
      const maxSort = get().accounts.reduce((m, a) => Math.max(m, a.sortOrder), 0)
      const newAccounts: ShopeeAccount[] = parsed.accounts.map((a, idx) => {
        const newId = genLocalId(`imp-acc-${idx}`)
        idMap.set(a.id, newId)
        return {
          ...a,
          withdrawnCoins: a.withdrawnCoins ?? 0,
          id: newId,
          userId: user.id,
          sortOrder: maxSort + idx + 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        }
      })
      createdAccCount = newAccounts.length

      const newVouchers: Voucher[] = (parsed.vouchers ?? [])
        .map((v, idx) => {
          const accId = idMap.get(v.accountId)
          if (!accId) return null
          return {
            ...v,
            id: genLocalId(`imp-v-${idx}`),
            userId: user.id,
            accountId: accId,
            createdAt: nowIso,
          }
        })
        .filter((x): x is Voucher => x !== null)
      createdVoucherCount = newVouchers.length

      const existingTitles = new Set(get().voucherPresets.map((p) => p.title.toLowerCase()))
      const newPresets: VoucherPreset[] = (parsed.voucherPresets ?? [])
        .filter((p) => !existingTitles.has(p.title.toLowerCase()))
        .map((p, idx) => ({
          ...p,
          id: genLocalId(`imp-p-${idx}`),
          userId: user.id,
          createdAt: nowIso,
        }))
      createdPresetCount = newPresets.length

      const existingPhoneNames = new Set(get().phones.map((p) => p.name.trim().toLowerCase()))
      const importedPhones: PhoneDevice[] = Array.isArray(parsed.phones)
        ? parsed.phones
            .filter((p) => p.name && !existingPhoneNames.has(p.name.trim().toLowerCase()))
            .map((p, idx) => ({
              ...p,
              id: genLocalId(`imp-phone-${idx}`),
              userId: user.id,
              createdAt: nowIso,
              updatedAt: nowIso,
            }))
        : []

      const existingCustomerNames = new Set(
        get().customerGroups.map((g) => g.name.trim().toLowerCase()),
      )
      const cgIdMap = new Map<string, string>()
      const importedCustomers: CustomerGroup[] = Array.isArray(parsed.customerGroups)
        ? parsed.customerGroups
            .filter((g) => {
              if (!g.name) return false
              const lower = g.name.trim().toLowerCase()
              if (existingCustomerNames.has(lower)) {
                const match = get().customerGroups.find(
                  (ex) => ex.name.trim().toLowerCase() === lower,
                )
                if (match) cgIdMap.set(g.id, match.id)
                return false
              }
              return true
            })
            .map((g, idx) => {
              const newId = genLocalId(`imp-cg-${idx}`)
              cgIdMap.set(g.id, newId)
              return {
                ...g,
                id: newId,
                userId: user.id,
                createdAt: nowIso,
                updatedAt: nowIso,
              }
            })
        : []

      const importedProducts: SavedProduct[] = Array.isArray(parsed.savedProducts)
        ? parsed.savedProducts
            .map((p, idx) => {
              const mappedGroupId = cgIdMap.get(p.customerGroupId)
              if (!mappedGroupId) return null
              return {
                ...p,
                id: genLocalId(`imp-prod-${idx}`),
                userId: user.id,
                customerGroupId: mappedGroupId,
                createdAt: nowIso,
                updatedAt: nowIso,
              }
            })
            .filter((x): x is SavedProduct => x !== null)
        : []

      set((s) => {
        const nextAccounts = [...s.accounts, ...newAccounts]
        return {
          phones: syncPhonesFromAccounts([...s.phones, ...importedPhones], nextAccounts, user.id),
          accounts: nextAccounts,
          vouchers: [...newVouchers, ...s.vouchers],
          voucherPresets: [...s.voucherPresets, ...newPresets],
          customerGroups: [...s.customerGroups, ...importedCustomers],
          savedProducts: [...importedProducts, ...s.savedProducts],
        }
      })

      get().pushToast(
        'success',
        `Restored ${createdAccCount} accounts, ${createdVoucherCount} vouchers, ${createdPresetCount} presets.`,
      )
      return { accounts: createdAccCount, vouchers: createdVoucherCount, presets: createdPresetCount }
    }

    if (parsed.accounts.length > 0) {
      const maxSort = get().accounts.reduce((m, a) => Math.max(m, a.sortOrder), 0)
      const accInserts = parsed.accounts.map((a, idx) => ({
        user_id: user.id,
        name: a.name,
        username: a.username ?? null,
        phone_last4: a.phoneLast4 ?? null,
        device_name: a.deviceName ?? null,
        tags: a.tags ?? [],
        status: a.status ?? 'active',
        coin_balance: Math.max(0, a.coinBalance ?? 0),
        expiring_coins: Math.max(0, a.expiringCoins ?? 0),
        expiring_date: a.expiringDate ?? null,
        checkin_streak: Math.max(0, a.checkinStreak ?? 0),
        last_checkin_date: a.lastCheckinDate ?? null,
        notes: a.notes ?? null,
        sort_order: maxSort + idx + 1,
      }))

      const { data: insertedAccs, error: accErr } = await supabase
        .from('shopee_accounts')
        .insert(accInserts)
        .select('*')
      if (accErr) throw accErr

      const mappedAccs = ((insertedAccs ?? []) as DbShopeeAccount[]).map(mapAccountFromDb)
      createdAccCount = mappedAccs.length
      parsed.accounts.forEach((orig, idx) => {
        if (mappedAccs[idx]) idMap.set(orig.id, mappedAccs[idx].id)
      })
    }

    if (Array.isArray(parsed.vouchers) && parsed.vouchers.length > 0) {
      const voucherInserts = parsed.vouchers
        .map((v) => {
          const mappedAccId = idMap.get(v.accountId)
          if (!mappedAccId) return null
          return {
            user_id: user.id,
            account_id: mappedAccId,
            title: v.title,
            code: v.code ?? null,
            discount_type: v.discountType ?? 'fixed',
            discount_value: Math.max(0, v.discountValue ?? 0),
            max_discount: v.maxDiscount ?? null,
            min_order_value: Math.max(0, v.minOrderValue ?? 0),
            status: v.status ?? 'available',
            expires_at: v.expiresAt ?? null,
            used_at: v.usedAt ?? null,
            notes: v.notes ?? null,
          }
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)

      if (voucherInserts.length > 0) {
        const { data: insertedVs, error: vErr } = await supabase
          .from('vouchers')
          .insert(voucherInserts)
          .select('*')
        if (vErr) throw vErr
        createdVoucherCount = (insertedVs ?? []).length
      }
    }

    if (Array.isArray(parsed.voucherPresets) && parsed.voucherPresets.length > 0) {
      const existingTitles = new Set(get().voucherPresets.map((p) => p.title.toLowerCase()))
      const presetInserts = parsed.voucherPresets
        .filter((p) => !existingTitles.has(p.title.toLowerCase()))
        .map((p) => ({
          user_id: user.id,
          title: p.title,
          discount_type: p.discountType ?? 'fixed',
          discount_value: Math.max(0, p.discountValue ?? 0),
          max_discount: p.maxDiscount ?? null,
          min_order_value: Math.max(0, p.minOrderValue ?? 0),
        }))

      if (presetInserts.length > 0) {
        const { data: insertedPs, error: pErr } = await supabase
          .from('voucher_presets')
          .insert(presetInserts)
          .select('*')
        if (pErr) throw pErr
        createdPresetCount = (insertedPs ?? []).length
      }
    }

    await get().fetchAllData(true)
    get().pushToast(
      'success',
      `Restored ${createdAccCount} accounts, ${createdVoucherCount} vouchers, ${createdPresetCount} presets.`,
    )
    return {
      accounts: createdAccCount,
      vouchers: createdVoucherCount,
      presets: createdPresetCount,
    }
  },
}))

useAppStore.subscribe((state) => {
  if (state.isLocalAdmin && state.user) {
    saveLocalAdminData({
      signedIn: true,
      phones: state.phones,
      accounts: state.accounts,
      taskTypes: state.taskTypes,
      dailyLogs: state.dailyLogs,
      vouchers: state.vouchers,
      voucherPresets: state.voucherPresets,
      transactions: state.transactions,
      customerGroups: state.customerGroups,
      savedProducts: state.savedProducts,
    })
  }
})

async function ensureDefaultUserSetup(userId: string) {
  const { data: existingTasks } = await supabase
    .from('coin_task_types')
    .select('id')
    .eq('user_id', userId)
    .limit(1)

  if (!existingTasks || existingTasks.length === 0) {
    await supabase.from('coin_task_types').upsert(
      DEFAULT_TASK_TYPES.map((t) => ({ ...t, user_id: userId })),
      { onConflict: 'user_id,key', ignoreDuplicates: true },
    )
  }

  const presetSeedFlag = `${SEEDED_PRESETS_KEY_PREFIX}${userId}`
  if (!localStorage.getItem(presetSeedFlag)) {
    const { data: existingPresets } = await supabase
      .from('voucher_presets')
      .select('id')
      .eq('user_id', userId)
      .limit(1)

    if (!existingPresets || existingPresets.length === 0) {
      await supabase
        .from('voucher_presets')
        .insert(DEFAULT_VOUCHER_PRESETS.map((p) => ({ ...p, user_id: userId })))
    }
    localStorage.setItem(presetSeedFlag, '1')
  }
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password.'
  }
  if (lower.includes('user already registered')) {
    return 'This email is already registered. Please switch to Sign In.'
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Email is not confirmed yet.'
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to connect to the server. Please check your internet connection.'
  }
  return message
}
