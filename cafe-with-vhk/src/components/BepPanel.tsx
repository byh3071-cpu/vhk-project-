'use client'

import { useMemo, useState } from 'react'
import { FormField } from '@/components/form-field'
import {
  aggregateByMonth,
  calcBep,
  prefillBepFromMonth,
  prefillBepFromSettlement,
} from '@/lib/calc'
import { formatCurrency } from '@/lib/format'
import { loadMenuSales } from '@/lib/storage/menuSales'
import { loadSettlements } from '@/lib/storage/settlements'
import { parseAmount, validateAmountField } from '@/lib/validation'

type LoadMode = 'month' | 'day'

export function BepPanel() {
  const settlements = useMemo(() => loadSettlements(), [])
  const months = useMemo(() => aggregateByMonth(settlements), [settlements])

  const [loadMode, setLoadMode] = useState<LoadMode>('month')
  const [selectedMonth, setSelectedMonth] = useState(() => months.at(-1)?.month ?? '')
  const [selectedDate, setSelectedDate] = useState(() => settlements[0]?.date ?? '')
  const [loadMessage, setLoadMessage] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [fixedCost, setFixedCost] = useState('')
  const [variableCost, setVariableCost] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const result = useMemo(() => {
    const fixed = parseAmount(fixedCost)
    const variable = parseAmount(variableCost)
    const price = parseAmount(unitPrice)
    if (fixed === null || variable === null || price === null) return null
    if (fixedCost === '' && variableCost === '' && unitPrice === '') return null
    return calcBep({
      fixedCost: fixed,
      variableCostPerUnit: variable,
      unitPrice: price,
    })
  }, [fixedCost, variableCost, unitPrice])

  function blurField(key: string, value: string) {
    const msg = value.trim()
      ? validateAmountField(value, { required: true, min: 0 })
      : null
    setFieldErrors((prev) => {
      const next = { ...prev }
      if (msg) next[key] = msg
      else delete next[key]
      return next
    })
  }

  function applyPrefill(fixed: number, variable?: number, unit?: number, label?: string) {
    setFixedCost(String(Math.round(fixed)))
    if (variable !== undefined) setVariableCost(String(Math.round(variable)))
    if (unit !== undefined) setUnitPrice(String(Math.round(unit)))
    setLoadMessage(label ?? null)
    setLoadError(null)
    setFieldErrors({})
  }

  function handleLoadFromSettlement() {
    setLoadMessage(null)
    setLoadError(null)

    const menuSales = loadMenuSales()

    if (loadMode === 'month') {
      const month = months.find((m) => m.month === selectedMonth)
      if (!month) {
        setLoadError('선택한 월의 정산 데이터가 없습니다.')
        return
      }
      const prefill = prefillBepFromMonth(month, menuSales)
      if (!prefill.ok) {
        setLoadError(prefill.error)
        return
      }
      applyPrefill(
        prefill.data.fixedCost,
        prefill.data.variableCostPerUnit,
        prefill.data.unitPrice,
        prefill.data.sourceLabel,
      )
      return
    }

    const settlement = settlements.find((s) => s.date === selectedDate)
    if (!settlement) {
      setLoadError('선택한 날짜의 정산 데이터가 없습니다.')
      return
    }
    const prefill = prefillBepFromSettlement(settlement, menuSales)
    if (!prefill.ok) {
      setLoadError(prefill.error)
      return
    }
    applyPrefill(
      prefill.data.fixedCost,
      prefill.data.variableCostPerUnit,
      prefill.data.unitPrice,
      prefill.data.sourceLabel,
    )
  }

  const hasSettlementData = settlements.length > 0

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <h2 className="mb-2 text-lg font-semibold">정산 데이터 불러오기</h2>
        <p className="mb-4 text-sm text-stone-600 dark:text-stone-400">
          고정비 = 인건비 + 기타비용 · 단가·변동비 = 해당 기간 메뉴 판매 가중평균
        </p>

        {!hasSettlementData ? (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            일별 정산 탭에서 데이터를 먼저 입력하세요.
          </p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="bep-load-mode"
                  checked={loadMode === 'month'}
                  onChange={() => setLoadMode('month')}
                />
                월별 집계
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="bep-load-mode"
                  checked={loadMode === 'day'}
                  onChange={() => setLoadMode('day')}
                />
                일별 정산
              </label>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              {loadMode === 'month' ? (
                <label className="block text-sm">
                  <span className="text-stone-600 dark:text-stone-400">월 선택</span>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="mt-1 block rounded border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-900"
                  >
                    {months.map((m) => (
                      <option key={m.month} value={m.month}>
                        {m.month}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block text-sm">
                  <span className="text-stone-600 dark:text-stone-400">날짜 선택</span>
                  <select
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="mt-1 block rounded border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-900"
                  >
                    {settlements.map((s) => (
                      <option key={s.id} value={s.date}>
                        {s.date}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <button
                type="button"
                onClick={handleLoadFromSettlement}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
              >
                정산에서 불러오기
              </button>
            </div>

            {loadError && (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
                {loadError}
              </p>
            )}
            {loadMessage && (
              <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">{loadMessage}</p>
            )}
          </>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <h2 className="mb-4 text-lg font-semibold">손익분기점(BEP) 계산기</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            label="고정비"
            type="number"
            value={fixedCost}
            onChange={setFixedCost}
            onBlur={() => blurField('fixedCost', fixedCost)}
            error={fieldErrors.fixedCost}
          />
          <FormField
            label="변동비(단위당)"
            type="number"
            value={variableCost}
            onChange={setVariableCost}
            onBlur={() => blurField('variableCost', variableCost)}
            error={fieldErrors.variableCost}
          />
          <FormField
            label="단가"
            type="number"
            value={unitPrice}
            onChange={setUnitPrice}
            onBlur={() => blurField('unitPrice', unitPrice)}
            error={fieldErrors.unitPrice}
          />
        </div>

        <div className="mt-6 rounded-lg bg-stone-50 p-4 text-sm dark:bg-stone-900/50">
          {!result ? (
            <p className="text-stone-500 dark:text-stone-400">값을 입력하면 BEP가 계산됩니다.</p>
          ) : result.ok ? (
            <>
              <p>
                BEP 수량:{' '}
                <strong>
                  {result.quantity.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}
                </strong>{' '}
                개
              </p>
              <p className="mt-2">
                BEP 매출액: <strong>{formatCurrency(result.revenue)}</strong>
              </p>
            </>
          ) : (
            <p className="text-red-600 dark:text-red-400" role="alert">
              {result.error}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
