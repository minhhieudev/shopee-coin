import { beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { useAppStore } from '../store/useAppStore'

describe('Shopee Coin Manager UI flows', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    window.history.replaceState({}, '', '/')
    useAppStore.getState().exitDemoMode()
    useAppStore.setState({
      authInitialized: true,
      authError: null,
      activeTab: 'accounts',
      darkMode: false,
      privacyMode: false,
      groupByDevice: true,
    })
  })

  it('renders AuthView, validates short password, and signs in with admin account', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Shopee Coin Manager' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Preview with sample data/i })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Email or Username')).toHaveValue('admin')
    expect(screen.getByLabelText('Password')).toHaveValue('1234567')

    // Switch to Sign Up tab and back
    await user.click(screen.getByRole('button', { name: /Sign Up/i }))
    expect(screen.getByPlaceholderText('Re-enter password')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }))

    // Enter invalid short password
    const emailInput = screen.getByLabelText('Email or Username')
    const passInput = screen.getByLabelText('Password')
    await user.clear(emailInput)
    await user.clear(passInput)
    await user.type(emailInput, 'test@example.com')
    await user.type(passInput, '123')
    await user.click(screen.getByRole('button', { name: /Continue/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 6 characters')

    // Sign in with temporary local admin credentials
    await user.clear(emailInput)
    await user.clear(passInput)
    await user.type(emailInput, 'admin')
    await user.type(passInput, '1234567')
    await user.click(screen.getByRole('button', { name: /Continue/i }))
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Accounts & Coins' })).toBeInTheDocument()
    })
    expect(useAppStore.getState().accounts.length).toBe(16)
    expect(screen.queryByText(/Viewing Demo Mode/i)).not.toBeInTheDocument()

    // Sign out back to AuthView
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Shopee Coin Manager' })).toBeInTheDocument()
    })
  })

  it('supports inline editing Unwithdrawn, Withdrawn, and Withdrawn Expiry in Accounts & Coins', async () => {
    const user = userEvent.setup()
    useAppStore.getState().enterDemoMode('accounts')
    render(<App />)

    const accBefore = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-1')!
    const initialUnwithdrawn = accBefore.coinBalance
    const initialWithdrawn = accBefore.withdrawnCoins

    // Inline edit Unwithdrawn coins (+500)
    await user.click(screen.getByRole('button', { name: `Edit unwithdrawn coins for ${accBefore.name}` }))
    const unInput = screen.getByLabelText(`Unwithdrawn coins input for ${accBefore.name}`)
    await user.clear(unInput)
    await user.type(unInput, `${initialUnwithdrawn + 500}{Enter}`)

    await waitFor(() => {
      const updated = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-1')!
      expect(updated.coinBalance).toBe(initialUnwithdrawn + 500)
    })

    // Inline edit Withdrawn coins (+1000)
    await user.click(screen.getByRole('button', { name: `Edit withdrawn coins for ${accBefore.name}` }))
    const wdInput = screen.getByLabelText(`Withdrawn coins input for ${accBefore.name}`)
    await user.clear(wdInput)
    await user.type(wdInput, `${initialWithdrawn + 1000}{Enter}`)

    await waitFor(() => {
      const updated = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-1')!
      expect(updated.withdrawnCoins).toBe(initialWithdrawn + 1000)
    })

    // Inline edit Withdrawn Coins Expiry Date
    await user.click(
      screen.getByRole('button', { name: `Edit withdrawn expiry date for ${accBefore.name}` }),
    )
    const expInput = screen.getByLabelText(`Withdrawn expiry date input for ${accBefore.name}`)
    await user.clear(expInput)
    await user.type(expInput, '2026-12-28{Enter}')

    await waitFor(() => {
      const updated = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-1')!
      expect(updated.withdrawnExpiringDate).toBe('2026-12-28')
    })

    // Single-cell inline edit for Gmail only (without opening full row edit)
    await user.click(screen.getByRole('button', { name: `Edit gmail for ${accBefore.name}` }))
    const singleGmailInput = screen.getByLabelText(`Gmail input for ${accBefore.name}`)
    await user.clear(singleGmailInput)
    await user.type(singleGmailInput, 'single.main@gmail.com{Enter}')

    await waitFor(() => {
      const updated = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-1')!
      expect(updated.gmail).toBe('single.main@gmail.com')
    })

    // Full inline row editing via Pencil -> update Gmail and Save directly on the row
    await user.click(screen.getByRole('button', { name: `Edit row for ${accBefore.name}` }))
    const rowGmailInput = screen.getByLabelText(`Row edit gmail for ${accBefore.name}`)
    await user.clear(rowGmailInput)
    await user.type(rowGmailInput, 'updated.main@gmail.com')
    await user.click(screen.getByRole('button', { name: `Save row edits for ${accBefore.name}` }))

    await waitFor(() => {
      const updated = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-1')!
      expect(updated.gmail).toBe('updated.main@gmail.com')
    })
  })

  it('supports bulk selection and BulkImportModal in AccountsView', async () => {
    const user = userEvent.setup()
    useAppStore.getState().enterDemoMode('accounts')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Accounts & Coins' })).toBeInTheDocument()
    const initialCount = useAppStore.getState().accounts.length

    // Toggle monthly coin limit on Main Acc 01 (starts Not Reached -> marks current month -> clears)
    const limitToggle = screen.getByRole('button', {
      name: 'Toggle monthly coin limit for Main Acc 01',
    })
    await user.click(limitToggle)
    await waitFor(() => {
      const acc = useAppStore.getState().accounts.find((a) => a.name === 'Main Acc 01')
      expect(acc?.monthlyCoinLimitMonth).toMatch(/^\d{4}-\d{2}$/)
    })
    await user.click(limitToggle)
    await waitFor(() => {
      const acc = useAppStore.getState().accounts.find((a) => a.name === 'Main Acc 01')
      expect(acc?.monthlyCoinLimitMonth).toBeNull()
    })

    // Select all on page using header checkbox
    const selectAllBtn = screen.getByRole('button', { name: 'Select all' })
    await user.click(selectAllBtn)
    expect(screen.getAllByText(new RegExp(`${initialCount} selected`)).length).toBeGreaterThanOrEqual(1)

    // Open Bulk Import Modal and import sample data
    await user.click(screen.getByRole('button', { name: /Paste Excel \/ CSV/i }))
    await user.click(screen.getByRole('button', { name: /Fill sample data/i }))
    const importConfirm = screen.getByRole('button', { name: /Import 4 Accounts/i })
    await user.click(importConfirm)

    expect(useAppStore.getState().accounts.length).toBe(initialCount + 4)
  })

  it('marks voucher used, shows elapsed time, and unmarks in VouchersView', async () => {
    const user = userEvent.setup()
    useAppStore.getState().enterDemoMode('vouchers')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Voucher Tracker' })).toBeInTheDocument()

    // Filter to Not Used accounts and toggle ShopeeFood Sub (demo-acc-3) to Used
    await user.click(screen.getByRole('button', { name: /Not Used/i }))
    await user.click(screen.getByRole('switch', { name: 'Toggle voucher used for ShopeeFood Sub' }))

    await waitFor(() => {
      const acc = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-3')!
      expect(acc.voucherUsed).toBe(true)
      expect(acc.lastVoucherUsedAt).toBeTruthy()
    })

    // Switch to Used tab and confirm "Just now" elapsed time renders, then toggle back to Not Used
    await user.click(screen.getByRole('button', { name: /^Used \(/i }))
    expect(screen.getAllByText('Just now').length).toBeGreaterThanOrEqual(1)

    await user.click(screen.getByRole('switch', { name: 'Toggle voucher used for ShopeeFood Sub' }))
    await waitFor(() => {
      const acc = useAppStore.getState().accounts.find((a) => a.id === 'demo-acc-3')!
      expect(acc.voucherUsed).toBe(false)
      expect(acc.lastVoucherUsedAt).toBeNull()
    })
  })

  it('renders DashboardView and SettingsView without runtime errors', async () => {
    const user = userEvent.setup()
    useAppStore.getState().enterDemoMode('dashboard')
    render(<App />)

    expect(screen.getByText(/Coin Distribution by Phone/i)).toBeInTheDocument()
    expect(screen.getByText(/Top 5 Accounts by Coins/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Settings & Backup/i }))
    expect(screen.getByText(/Daily Coin Sources/i)).toBeInTheDocument()
    expect(screen.getByText(/^Voucher Presets$/i)).toBeInTheDocument()
  })

  it('manages Phones and Gmail-linked Shopee accounts in PhonesView', async () => {
    const user = userEvent.setup()
    useAppStore.getState().enterDemoMode('phones')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Phones & Accounts' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Samsung 1' })).toBeInTheDocument()
    expect(screen.getByText('Samsung 10')).toBeInTheDocument()
    expect(screen.getByText('Redmi Note 8 Pro')).toBeInTheDocument()
    expect(screen.getByText('iPhone 14 Plus')).toBeInTheDocument()

    // View all accounts (initially unassigned until user assigns phones)
    await user.click(screen.getByRole('button', { name: /All Phones/i }))
    expect(screen.getByText('hieu.main01@gmail.com')).toBeInTheDocument()

    // Add a new phone
    await user.click(screen.getByRole('button', { name: /Add Phone/i }))
    await user.type(screen.getByPlaceholderText(/e\.g\. iPhone 15 Pro/i), 'Oppo Reno 11')
    await user.type(screen.getByPlaceholderText(/e\.g\. iOS 18, Android 14/i), 'ColorOS 14')

    const dialogSubmit = screen
      .getAllByRole('button', { name: /^Add Phone$/i })
      .find((b) => b.getAttribute('type') === 'submit')!
    await user.click(dialogSubmit)

    await waitFor(() => {
      expect(useAppStore.getState().phones.some((p) => p.name === 'Oppo Reno 11')).toBe(true)
    })
    expect(screen.getByText(/No Shopee accounts found on this phone/i)).toBeInTheDocument()

    // Ensure phone status filter is removed in Split view
    expect(screen.queryByLabelText('Filter phone status')).not.toBeInTheDocument()

    // Switch to Table View and back to Split View
    await user.click(screen.getByRole('button', { name: 'Table view' }))
    expect(screen.getByRole('heading', { name: 'Phone Inventory' })).toBeInTheDocument()
    expect(screen.getByText('Samsung 1')).toBeInTheDocument()
    expect(screen.queryByLabelText('Filter phone status')).not.toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: /^Status$/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Split view' }))
    expect(screen.getByRole('heading', { name: 'Oppo Reno 11' })).toBeInTheDocument()
  })

  it('manages Customer Groups, saved product links, QR preview, and order status in ProductsView', async () => {
    const user = userEvent.setup()
    useAppStore.getState().enterDemoMode('products')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Saved Products' })).toBeInTheDocument()
    expect(screen.getByText('Hiếu Minh')).toBeInTheDocument()
    expect(screen.getByText('Hiếu Tino')).toBeInTheDocument()

    // Create a new customer group
    await user.click(screen.getByRole('button', { name: /New Customer/i }))
    await user.type(screen.getByPlaceholderText(/e\.g\. Hiếu Minh/i), 'Minh Khoa')
    await user.click(screen.getByRole('button', { name: /Create Customer/i }))

    await waitFor(() => {
      expect(useAppStore.getState().customerGroups.some((g) => g.name === 'Minh Khoa')).toBe(true)
    })

    // Add a product with Shopee link under Minh Khoa
    await user.click(screen.getByRole('button', { name: /Add Product/i }))
    await user.type(
      screen.getByPlaceholderText(/e\.g\. Anker Nano II/i),
      'Sony WH-1000XM5 Headphones',
    )
    await user.type(
      screen.getByPlaceholderText(/https:\/\/shopee\.vn/i),
      'https://shopee.vn/sony-wh-1000xm5-i.999.111',
    )
    await user.click(screen.getByRole('button', { name: /^Save Product$/i }))

    await waitFor(() => {
      expect(
        useAppStore
          .getState()
          .savedProducts.some((p) => p.title === 'Sony WH-1000XM5 Headphones'),
      ).toBe(true)
    })

    // Toggle status Pending -> Ordered
    await user.click(
      screen.getByRole('button', { name: 'Toggle status for Sony WH-1000XM5 Headphones' }),
    )
    await waitFor(() => {
      const saved = useAppStore
        .getState()
        .savedProducts.find((p) => p.title === 'Sony WH-1000XM5 Headphones')!
      expect(saved.status).toBe('ordered')
    })

    // Open QR Preview modal
    await user.click(
      screen.getByRole('button', { name: 'View QR for Sony WH-1000XM5 Headphones' }),
    )
    expect(screen.getByRole('button', { name: /Close QR preview/i })).toBeInTheDocument()
  })
})
