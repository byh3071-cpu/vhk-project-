'use client'

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCurrency } from '@/lib/format'
import type { Settlement } from '@/types/settlement'

interface RevenueChartProps {
  settlements: Settlement[]
}

export default function RevenueChart({ settlements }: RevenueChartProps) {
  const chartData = [...settlements]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((item) => ({
      date: item.date.slice(5).replace('-', '/'),
      revenue: item.revenue,
      netProfit: item.netProfit,
    }))

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white text-stone-500 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-400">
        차트를 표시할 데이터가 없습니다.
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">일별 매출 추이</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">최근 {chartData.length}일</p>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-600" />
          <XAxis dataKey="date" tick={{ fill: '#78716c', fontSize: 12 }} />
          <YAxis
            tick={{ fill: '#78716c', fontSize: 12 }}
            tickFormatter={(value: number) => `${Math.round(value / 10000)}만`}
          />
          <Tooltip
            formatter={(value) => formatCurrency(Number(value))}
            labelFormatter={(label) => `${label}`}
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e7e5e4',
              fontSize: '13px',
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="revenue"
            name="매출"
            stroke="#b45309"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="netProfit"
            name="순이익"
            stroke="#059669"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
