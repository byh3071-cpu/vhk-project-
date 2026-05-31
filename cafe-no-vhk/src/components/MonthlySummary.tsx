'use client'

import { useMemo, useState } from 'react'
import { compareMonths, getAvailableMonths } from '@/lib/calculations'
import { currentMonthString, formatChange, formatCurrency, formatMonth, formatPercent } from '@/lib/format'
import type { Settlement } from '@/types/settlement'

interface MonthlySummaryProps {
  settlements: Settlement[]
}

function ChangeBadge({ value, isPercent = false }: { value: number; isPercent?: boolean }) {
  if (value === 0) return <span className="text-stone-400">—</span>

  const positive = value > 0
  return (
    <span className={positive ? 'text-emerald-600' : 'text-red-500'}>
      {formatChange(value, isPercent)}
    </span>
  )
}

function MonthOverMonth({
  previous,
  change,
  changeRate,
}: {
  previous: boolean
  change: number
  changeRate: number
}) {
  if (!previous) {
    return <p className="mt-2 text-xs text-stone-400">전월 대비 —</p>
  }

  return (
    <p className="mt-2 text-xs text-stone-500">
      전월 대비 <ChangeBadge value={change} /> (<ChangeBadge value={changeRate} isPercent />)
    </p>
  )
}

export default function MonthlySummary({ settlements }: MonthlySummaryProps) {
  const months = useMemo(() => getAvailableMonths(settlements), [settlements])
  const [selectedMonth, setSelectedMonth] = useState(currentMonthString())

  const activeMonth = months.includes(selectedMonth) ? selectedMonth : months[0] ?? selectedMonth
  const comparison = useMemo(
    () => compareMonths(settlements, activeMonth),
    [settlements, activeMonth]
  )

  const { current, previous } = comparison
  const hasPrevious = previous !== null

  if (settlements.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-400">
        월별 집계를 표시할 정산 데이터가 없습니다.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">월별 집계</h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">전월 대비 증감을 함께 확인합니다</p>
        </div>
        <select
          value={activeMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none"
        >
          {months.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </select>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-4 shadow-sm">
          <p className="text-sm text-stone-500">월 매출</p>
          <p className="mt-1 text-xl font-bold text-stone-900">{formatCurrency(current.revenue)}</p>
          <MonthOverMonth
            previous={hasPrevious}
            change={comparison.revenueChange}
            changeRate={comparison.revenueChangeRate}
          />
        </div>
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-4 shadow-sm">
          <p className="text-sm text-stone-500">월 순이익</p>
          <p className={`mt-1 text-xl font-bold ${current.netProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {formatCurrency(current.netProfit)}
          </p>
          <MonthOverMonth
            previous={hasPrevious}
            change={comparison.profitChange}
            changeRate={comparison.profitChangeRate}
          />
        </div>
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-4 shadow-sm">
          <p className="text-sm text-stone-500">마진율</p>
          <p className={`mt-1 text-xl font-bold ${current.marginRate >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {formatPercent(current.marginRate)}
          </p>
          {previous ? (
            <p className="mt-2 text-xs text-stone-500">전월 {formatPercent(previous.marginRate)}</p>
          ) : (
            <p className="mt-2 text-xs text-stone-400">전월 —</p>
          )}
        </div>
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-4 shadow-sm">
          <p className="text-sm text-stone-500">정산 일수</p>
          <p className="mt-1 text-xl font-bold text-stone-900">{current.days}일</p>
          {previous ? (
            <p className="mt-2 text-xs text-stone-500">전월 {previous.days}일</p>
          ) : (
            <p className="mt-2 text-xs text-stone-400">전월 —</p>
          )}
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 shadow-sm">
        <div className="border-b border-stone-200 px-6 py-4">
          <h3 className="font-semibold text-stone-800">{formatMonth(activeMonth)} 비용 구조</h3>
        </div>
        <div className="grid gap-px bg-stone-100 sm:grid-cols-4">
          {[
            { label: '원가', value: current.cost },
            { label: '인건비', value: current.laborCost },
            { label: '기타비용', value: current.otherCost },
            { label: '순이익', value: current.netProfit },
          ].map((item) => (
            <div key={item.label} className="bg-white px-4 py-4">
              <p className="text-sm text-stone-500">{item.label}</p>
              <p className="mt-1 font-semibold text-stone-800">{formatCurrency(item.value)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
