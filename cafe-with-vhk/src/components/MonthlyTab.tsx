'use client'

import { useMemo } from 'react'
import { aggregateByMonth, compareToPreviousMonth } from '@/lib/calc'
import { formatCurrency, formatPercent } from '@/lib/format'
import { loadSettlements } from '@/lib/storage/settlements'

function DirectionBadge({ direction }: { direction: 'up' | 'down' | 'flat' | 'none' }) {
  if (direction === 'none') return <span className="text-stone-400">—</span>
  const map = {
    up: { label: '▲', className: 'text-emerald-600 dark:text-emerald-400' },
    down: { label: '▼', className: 'text-red-600 dark:text-red-400' },
    flat: { label: '—', className: 'text-stone-500 dark:text-stone-400' },
  }
  const { label, className } = map[direction]
  return <span className={`font-bold ${className}`}>{label}</span>
}

function ComparisonCell({
  label,
  current,
  previous,
}: {
  label: string
  current: number
  previous: number | undefined
}) {
  const { delta, rate, direction } = compareToPreviousMonth(current, previous)
  return (
    <div className="text-sm">
      <span className="text-stone-500">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <DirectionBadge direction={direction} />
        <span>
          {direction === 'none'
            ? '전월 대비 —'
            : `${delta >= 0 ? '+' : ''}${formatCurrency(delta)}${
                rate !== null ? ` (${rate >= 0 ? '+' : ''}${formatPercent(rate)})` : ''
              }`}
        </span>
      </div>
    </div>
  )
}

export function MonthlyTab() {
  const settlements = useMemo(() => loadSettlements(), [])
  const months = useMemo(() => aggregateByMonth(settlements), [settlements])

  if (months.length === 0) {
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        월별 집계할 일별 정산이 없습니다.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">월별 집계 · 전월 대비</h2>
      {months.map((m, i) => {
        const prev = i > 0 ? months[i - 1] : undefined
        return (
          <article
            key={m.month}
            className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <h3 className="text-base font-semibold text-amber-900 dark:text-amber-400">{m.month}</h3>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-stone-500">매출</dt>
                <dd className="font-medium">{formatCurrency(m.revenue)}</dd>
              </div>
              <div>
                <dt className="text-stone-500">순이익</dt>
                <dd className="font-medium">{formatCurrency(m.netProfit)}</dd>
              </div>
              <div>
                <dt className="text-stone-500">원가 합계</dt>
                <dd>{formatCurrency(m.cost)}</dd>
              </div>
              <div>
                <dt className="text-stone-500">인건비+기타</dt>
                <dd>{formatCurrency(m.laborCost + m.otherCost)}</dd>
              </div>
            </dl>
            <div className="mt-4 grid gap-3 border-t border-stone-100 pt-4 dark:border-stone-700 sm:grid-cols-2">
              <ComparisonCell label="매출 전월 대비" current={m.revenue} previous={prev?.revenue} />
              <ComparisonCell
                label="순이익 전월 대비"
                current={m.netProfit}
                previous={prev?.netProfit}
              />
            </div>
          </article>
        )
      })}
    </div>
  )
}
