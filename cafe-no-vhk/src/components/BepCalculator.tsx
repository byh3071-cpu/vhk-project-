'use client'

import { useMemo, useState } from 'react'
import { calcBep, deriveBepFromSettlements, getAvailableMonths } from '@/lib/calculations'
import { currentMonthString, formatCurrency, formatMonth, formatPercent } from '@/lib/format'
import type { Settlement } from '@/types/settlement'

interface BepCalculatorProps {
  settlements: Settlement[]
}

function parseAmount(value: string): number {
  const parsed = Number(value.replace(/,/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}

export default function BepCalculator({ settlements }: BepCalculatorProps) {
  const months = useMemo(() => getAvailableMonths(settlements), [settlements])
  const defaultMonth = months.includes(currentMonthString())
    ? currentMonthString()
    : months[0] ?? currentMonthString()

  const [sourceMonth, setSourceMonth] = useState(defaultMonth)
  const [fixedCosts, setFixedCosts] = useState('')
  const [variableCostRate, setVariableCostRate] = useState('')

  const activeMonth = months.includes(sourceMonth) ? sourceMonth : defaultMonth

  const result = useMemo(() => {
    const fixed = parseAmount(fixedCosts)
    const variable = parseAmount(variableCostRate)

    if (fixed <= 0 || variable <= 0 || variable >= 100) return null

    return calcBep({ fixedCosts: fixed, variableCostRate: variable })
  }, [fixedCosts, variableCostRate])

  const applyFromData = () => {
    const derived = deriveBepFromSettlements(settlements, activeMonth)

    if (derived.fixedCosts <= 0 && derived.variableCostRate <= 0) {
      window.alert(`${formatMonth(activeMonth)} 정산 데이터가 없습니다. 다른 월을 선택하거나 일별 정산을 입력하세요.`)
      return
    }

    setFixedCosts(String(Math.round(derived.fixedCosts)))
    setVariableCostRate(String(derived.variableCostRate.toFixed(1)))
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">손익분기점(BEP) 계산기</h2>
            <p className="mt-1 text-sm text-stone-500">
              BEP 매출 = 고정비 ÷ (1 − 변동비율)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {months.length > 0 ? (
              <select
                value={activeMonth}
                onChange={(e) => setSourceMonth(e.target.value)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm focus:border-amber-600 focus:outline-none"
              >
                {months.map((month) => (
                  <option key={month} value={month}>
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-sm text-stone-400">정산 데이터 없음</span>
            )}
            <button
              type="button"
              onClick={applyFromData}
              disabled={months.length === 0}
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-800 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              데이터 불러오기
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm text-stone-600">
            월 고정비 (원)
            <input
              type="number"
              min="0"
              step="1"
              value={fixedCosts}
              onChange={(e) => setFixedCosts(e.target.value)}
              placeholder="인건비 + 기타비용"
              className="rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none"
            />
            <span className="text-xs text-stone-400">인건비, 임대료 등 변하지 않는 비용</span>
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-stone-600">
            변동비율 (%)
            <input
              type="number"
              min="0"
              max="99"
              step="0.1"
              value={variableCostRate}
              onChange={(e) => setVariableCostRate(e.target.value)}
              placeholder="원가 ÷ 매출 × 100"
              className="rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none"
            />
            <span className="text-xs text-stone-400">재료비 등 매출에 비례하는 비용 비율</span>
          </label>
        </div>
      </div>

      {result ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-5 shadow-sm">
            <p className="text-sm text-stone-500">손익분기 매출 (월)</p>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {formatCurrency(result.breakEvenRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-5 shadow-sm">
            <p className="text-sm text-stone-500">일별 BEP (30일 기준)</p>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {formatCurrency(result.dailyBreakEven)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800 p-5 shadow-sm">
            <p className="text-sm text-stone-500">공헌이익률</p>
            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatPercent(result.contributionMarginRate)}
            </p>
          </div>
        </section>
      ) : (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          고정비와 변동비율(1~99%)을 입력하면 BEP를 계산합니다.
        </div>
      )}

      <p className="text-xs text-stone-400">
        변동비율 = 원가 ÷ 매출. 고정비 = 인건비 + 기타비용. 데이터 불러오기는 선택한 월의 정산 합계를 사용합니다.
      </p>
    </div>
  )
}
