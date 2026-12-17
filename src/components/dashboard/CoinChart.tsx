import { useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAppStore } from '../../store/useAppStore'
import { formatDayMonth, getPastVietnamDateKeys } from '../../lib/date'
import { formatNumber, maskAccountName } from '../../lib/calculator'

type ChartMode = 'devices' | 'activity'

function shortenLabel(text: string, maxLen = 12): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text
}

export function CoinChart() {
  const accounts = useAppStore((s) => s.accounts)
  const dailyLogs = useAppStore((s) => s.dailyLogs)
  const darkMode = useAppStore((s) => s.darkMode)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const [mode, setMode] = useState<ChartMode>('devices')
  const [range, setRange] = useState<7 | 30>(7)

  const totals = useMemo(() => {
    let unwithdrawn = 0
    let withdrawn = 0
    for (const acc of accounts) {
      unwithdrawn += Math.max(0, acc.coinBalance || 0)
      withdrawn += Math.max(0, acc.withdrawnCoins || 0)
    }
    return { unwithdrawn, withdrawn }
  }, [accounts])

  const deviceData = useMemo(() => {
    const map = new Map<string, { unwithdrawn: number; withdrawn: number }>()
    for (const acc of accounts) {
      const dev = acc.deviceName?.trim() || 'Unassigned'
      const cur = map.get(dev) ?? { unwithdrawn: 0, withdrawn: 0 }
      cur.unwithdrawn += Math.max(0, acc.coinBalance || 0)
      cur.withdrawn += Math.max(0, acc.withdrawnCoins || 0)
      map.set(dev, cur)
    }
    return Array.from(map.entries())
      .map(([device, vals]) => ({
        label: shortenLabel(device, 13),
        fullName: device,
        unwithdrawn: vals.unwithdrawn,
        withdrawn: vals.withdrawn,
        total: vals.unwithdrawn + vals.withdrawn,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 7)
  }, [accounts])

  const topAccountsChartData = useMemo(() => {
    return [...accounts]
      .map((acc) => {
        const displayName = maskAccountName(acc.name, privacyMode)
        const unwithdrawn = Math.max(0, acc.coinBalance || 0)
        const withdrawn = Math.max(0, acc.withdrawnCoins || 0)
        return {
          label: shortenLabel(displayName, 12),
          fullName: displayName,
          unwithdrawn,
          withdrawn,
          total: unwithdrawn + withdrawn,
        }
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 8)
  }, [accounts, privacyMode])

  const hasMultiDevices = deviceData.length > 1
  const chartData = hasMultiDevices ? deviceData : topAccountsChartData

  const activityData = useMemo(() => {
    const keys = getPastVietnamDateKeys(range)
    const sumByDay = new Map<string, number>()
    for (const log of dailyLogs) {
      if (!log.isDone) continue
      sumByDay.set(log.dateKey, (sumByDay.get(log.dateKey) ?? 0) + log.coinsEarned)
    }
    return keys.map((key) => ({
      dateKey: key,
      label: formatDayMonth(key),
      coins: sumByDay.get(key) ?? 0,
    }))
  }, [dailyLogs, range])

  const axisColor = darkMode ? '#94A3B8' : '#64748B'
  const gridStroke = darkMode ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.06)'
  const tooltipStyle = {
    borderRadius: '12px',
    border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    color: darkMode ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
  }

  return (
    <div className="card-surface rounded-2xl p-3.5 sm:p-4 h-full flex flex-col justify-between gap-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                {mode === 'devices'
                  ? 'Coin Distribution by Phone'
                  : `Coins Activity (${range}d)`}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {mode === 'devices'
                  ? hasMultiDevices
                    ? 'Unwithdrawn vs withdrawn balance across phones'
                    : 'Top accounts breakdown · assign phones to group by device'
                  : 'Recorded coin history over recent days'}
              </p>
            </div>
          </div>

          {mode === 'devices' && (
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums-inter">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-gradient-to-b from-[#FF6433] to-[#F59E0B]" />
                <span>Unwithdrawn ·</span>
                <strong className="text-amber-600 dark:text-amber-400">
                  {formatNumber(totals.unwithdrawn)}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                <span>Withdrawn ·</span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {formatNumber(totals.withdrawn)}
                </strong>
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 gap-0.5">
            <button
              type="button"
              onClick={() => setMode('devices')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'devices'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              By Phone
            </button>
            <button
              type="button"
              onClick={() => setMode('activity')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'activity'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Activity
            </button>
          </div>

          {mode === 'activity' && (
            <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 gap-0.5">
              {([7, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRange(days)}
                  className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    range === days
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 min-h-[155px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={155}>
          {mode === 'devices' ? (
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              barGap={5}
            >
              <defs>
                <linearGradient id="unwithdrawnBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EE4D2D" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <linearGradient id="withdrawnBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fontWeight: 600, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                cursor={{ fill: darkMode ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                labelFormatter={(_label, payload) => {
                  const first = payload?.[0]?.payload as { fullName?: string } | undefined
                  return first?.fullName ?? String(_label)
                }}
                formatter={(value: number, name: string) => [
                  `${formatNumber(value)} coins`,
                  name === 'unwithdrawn' ? 'Unwithdrawn' : 'Withdrawn',
                ]}
                contentStyle={tooltipStyle}
              />
              <Bar
                dataKey="unwithdrawn"
                fill="url(#unwithdrawnBarGrad)"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
              <Bar
                dataKey="withdrawn"
                fill="url(#withdrawnBarGrad)"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
            </BarChart>
          ) : (
            <AreaChart data={activityData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="coinAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EE4D2D" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                interval={range === 30 ? 4 : 0}
              />
              <YAxis
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                formatter={(value: number) => [`${formatNumber(value)} coins`, 'Earned']}
                labelFormatter={(label: string) => `Date ${label}`}
                contentStyle={tooltipStyle}
              />
              <Area
                type="monotone"
                dataKey="coins"
                stroke="#EE4D2D"
                strokeWidth={2.5}
                fill="url(#coinAreaGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}
