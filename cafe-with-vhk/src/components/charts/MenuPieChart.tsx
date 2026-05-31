'use client'

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { aggregateMenuSales } from '@/lib/calc'
import { formatCurrency } from '@/lib/format'
import type { MenuSale } from '@/types/menu'
import { useTheme } from '@/components/ThemeProvider'

const COLORS = ['#d97706', '#b45309', '#92400e', '#78716c', '#a8a29e', '#57534e']

type Props = {
  sales: MenuSale[]
}

export function MenuPieChart({ sales }: Props) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const aggregates = aggregateMenuSales(sales)

  if (aggregates.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-600 dark:text-stone-400">
        메뉴 비중을 표시하려면 판매 데이터를 입력하세요.
      </p>
    )
  }

  const data = aggregates.map((m) => ({
    name: m.menuName,
    value: m.revenue,
  }))

  const tooltipBg = isDark ? '#292524' : '#ffffff'
  const tooltipBorder = isDark ? '#57534e' : '#d6d3d1'

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={48}
            outerRadius={80}
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              color: isDark ? '#fafaf9' : '#1c1917',
            }}
            formatter={(value) => formatCurrency(Number(value))}
          />
          <Legend wrapperStyle={{ color: isDark ? '#a8a29e' : '#57534e', fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
