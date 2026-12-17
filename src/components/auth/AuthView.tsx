import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Ticket,
  UserPlus,
  Zap,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { BrandLogo } from '../common/BrandLogo'

export function AuthView() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('admin')
  const [password, setPassword] = useState('1234567')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberSession, setRememberSession] = useState(true)
  const [localError, setLocalError] = useState<string | null>(null)

  const signIn = useAppStore((s) => s.signIn)
  const signUp = useAppStore((s) => s.signUp)
  const authLoading = useAppStore((s) => s.authLoading)
  const authError = useAppStore((s) => s.authError)
  const clearAuthError = useAppStore((s) => s.clearAuthError)

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode)
    setLocalError(null)
    clearAuthError()
    if (nextMode === 'register') {
      if (email === 'admin' && password === '1234567') {
        setEmail('')
        setPassword('')
      }
      setConfirmPassword('')
    } else if (!email && !password) {
      setEmail('admin')
      setPassword('1234567')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    clearAuthError()

    const cleanEmail = email.trim()
    const isLocalAdminAttempt = mode === 'login' && cleanEmail.toLowerCase() === 'admin'
    if (!cleanEmail || (!isLocalAdminAttempt && !cleanEmail.includes('@'))) {
      setLocalError('Please enter a valid email address or username.')
      return
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.')
      return
    }
    if (mode === 'register' && password !== confirmPassword) {
      setLocalError('Passwords do not match.')
      return
    }

    if (mode === 'login') {
      await signIn(email, password)
    } else {
      await signUp(email, password)
    }
  }

  const displayError = localError || authError

  return (
    <div className="min-h-dvh bg-[#F7F7F5] dark:bg-[#0B0F19] auth-radial-glow flex flex-col justify-between">
      {/* Top SaaS Header Bar */}
      <header className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-3 pb-1 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" showText />
          <span className="hidden md:inline-block text-xs text-slate-400 border-l border-slate-200 dark:border-slate-800 pl-3">
            Coins & vouchers workspace
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Cloud Sync</span>
          </span>
        </div>
      </header>

      {/* Main Centered Auth Card + Feature Strip */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-1.5">
        <div className="w-full max-w-[420px] card-surface rounded-3xl p-4 sm:p-5">
          {/* Top Brand Emblem */}
          <div className="flex flex-col items-center text-center mb-3.5">
            <div className="inline-flex">
              <BrandLogo size="md" showText={false} />
            </div>
            <h1 className="mt-2.5 text-[21px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Shopee Coin Manager
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-snug max-w-xs">
              Sign in to manage your accounts, daily rewards, and vouchers.
            </p>
          </div>

          {/* Segmented Switcher with Icons */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 mb-3.5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-1.5 text-sm font-semibold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <LogIn className={`w-3.5 h-3.5 ${mode === 'login' ? 'text-[#EE4D2D]' : ''}`} />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-1.5 text-sm font-semibold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className={`w-3.5 h-3.5 ${mode === 'register' ? 'text-[#EE4D2D]' : ''}`} />
              <span>Sign Up</span>
            </button>
          </div>

          {displayError && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Email or Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="text"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com or admin"
                  className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D] focus:ring-3 focus:ring-[#EE4D2D]/15 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-10 pl-10 pr-10 rounded-xl bg-slate-50/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D] focus:ring-3 focus:ring-[#EE4D2D]/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D] focus:ring-3 focus:ring-[#EE4D2D]/15 transition-all"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-[#EE4D2D] cursor-pointer"
                />
                <span>Remember session</span>
              </label>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Trusted device
              </span>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 rounded-xl btn-primary-coral font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {mode === 'login' ? 'Continue' : 'Create Account'}
              </span>
              {!authLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Bottom Trust Note */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Private &amp; encrypted cloud sync</span>
          </div>
        </div>

        {/* 3 Compact Feature Highlight Cards */}
        <div className="w-full max-w-[600px] grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
          <div className="kpi-card-gradient rounded-2xl px-3 py-2 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 flex items-center justify-center shrink-0">
              <Zap className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">Daily Rewards</p>
              <p className="text-[10px] text-slate-400 truncate">Track daily tasks</p>
            </div>
          </div>

          <div className="kpi-card-gradient rounded-2xl px-3 py-2 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Ticket className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">Deal Optimizer</p>
              <p className="text-[10px] text-slate-400 truncate">Vouchers &amp; coins</p>
            </div>
          </div>

          <div className="kpi-card-gradient rounded-2xl px-3 py-2 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">Private &amp; Secure</p>
              <p className="text-[10px] text-slate-400 truncate">Encrypted storage</p>
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-2 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <span>Shopee Coin Manager</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
            v1.0
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>GMT+7 · Daily reset 00:00</span>
        </div>
      </footer>
    </div>
  )
}
