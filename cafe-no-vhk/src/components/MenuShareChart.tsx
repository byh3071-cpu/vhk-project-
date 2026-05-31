'use client'

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { analyzeMenus } from '@/lib/calculations'
import { formatCurrency, formatPercent } from '@/lib/format'
import type { MenuSale } from '@/types/menu'

const COLORS = ['#b45309', '#d97706', '#f59e0b', '#78716c', '#a8a29e', '#57534e']

interface MenuShareChartProps {
  sales: MenuSale[]
}

export default function MenuShareChart({ sales }: MenuShareChartProps) {
  const stats = analyzeMenus(sales)
  const chartData = stats
    .filter((item) => item.totalRevenue > 0)
    .slice(0, 8)
    .map((item) => ({
      name: item.menuName,
      value: item.totalRevenue,
      share: 0,
    }))

  const total = chartData.reduce((sum, item) => sum + item.value, 0)
  const dataWithShare = chartData.map((item) => ({
    ...item,
    share: total > 0 ? (item.value / total) * 100 : 0,
  }))

  if (dataWithShare.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white text-stone-500 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-400">
        메뉴 비중 차트를 표시할 데이터가 없습니다.
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">메뉴 매출 비중</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">상위 {dataWithShare.length}개 메뉴</p>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={dataWithShare}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={96}
            label={({ name, percent }) =>
              `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`
            }
            labelLine={false}
          >
            {dataWithShare.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatCurrency(Number(value))}
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e7e5e4',
              fontSize: '13px',
            }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      <ul className="mt-4 space-y-1 text-sm text-stone-600 dark:text-stone-300">
        {dataWithShare.map((item) => (
          <li key={item.name} className="flex justify-between">
            <span>{item.name}</span>
            <span>{formatPercent(item.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
