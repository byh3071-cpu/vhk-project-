'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCurrency } from '@/lib/format'
import type { Settlement } from '@/types/settlement'
import { useTheme } from '@/components/ThemeProvider'

type Props = {
  settlements: Settlement[]
}

export function RevenueChart({ settlements }: Props) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  if (settlements.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-600 dark:text-stone-400">
        매출 추이를 표시하려면 정산 데이터를 입력하세요.
      </p>
    )
  }

  const data = [...settlements]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((s) => ({
      date: s.date.slice(5),
      revenue: s.revenue,
      netProfit: s.netProfit,
    }))

  const grid = isDark ? '#44403c' : '#e7e5e4'
  const text = isDark ? '#a8a29e' : '#57534e'
  const tooltipBg = isDark ? '#292524' : '#ffffff'
  const tooltipBorder = isDark ? '#57534e' : '#d6d3d1'

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={grid} />
          <XAxis dataKey="date" tick={{ fill: text, fontSize: 12 }} />
          <YAxis
            tick={{ fill: text, fontSize: 12 }}
            tickFormatter={(v: number) => `${Math.round(v / 10000)}만`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              color: isDark ? '#fafaf9' : '#1c1917',
            }}
            formatter={(value, name) => [
              formatCurrency(Number(value)),
              name === 'revenue' ? '매출' : '순이익',
            ]}
          />
          <Bar dataKey="revenue" fill="#d97706" name="revenue" radius={[4, 4, 0, 0]} />
          <Bar dataKey="netProfit" fill="#78716c" name="netProfit" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
