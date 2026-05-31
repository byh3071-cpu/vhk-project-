'use client'

import { useEffect, useMemo, useState } from 'react'
import { calcMarginRate, calcNetProfit } from '@/types/settlement'
import { formatCurrency, formatPercent, todayString } from '@/lib/format'
import { parseAmountInput, validateSettlementInput } from '@/lib/validation'
import type { Settlement, SettlementInput } from '@/types/settlement'

interface SettlementFormProps {
  onSave: (input: SettlementInput) => boolean
  editing?: Settlement | null
  onCancelEdit?: () => void
}

const inputClass =
  'rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:focus:ring-amber-900/40'

export default function SettlementForm({ onSave, editing, onCancelEdit }: SettlementFormProps) {
  const [date, setDate] = useState(editing?.date ?? todayString())
  const [revenue, setRevenue] = useState(String(editing?.revenue ?? ''))
  const [cost, setCost] = useState(String(editing?.cost ?? ''))
  const [laborCost, setLaborCost] = useState(String(editing?.laborCost ?? ''))
  const [otherCost, setOtherCost] = useState(String(editing?.otherCost ?? ''))
  const [error, setError] = useState('')

  useEffect(() => {
    if (editing) {
      setDate(editing.date)
      setRevenue(String(editing.revenue))
      setCost(String(editing.cost))
      setLaborCost(String(editing.laborCost))
      setOtherCost(String(editing.otherCost))
    } else {
      setDate(todayString())
      setRevenue('')
      setCost('')
      setLaborCost('')
      setOtherCost('')
    }
    setError('')
  }, [editing])

  const amounts = useMemo(() => {
    const revenueNum = parseAmountInput(revenue)
    const costNum = parseAmountInput(cost)
    const laborCostNum = parseAmountInput(laborCost)
    const otherCostNum = parseAmountInput(otherCost)
    return { revenueNum, costNum, laborCostNum, otherCostNum }
  }, [revenue, cost, laborCost, otherCost])

  const netProfit = useMemo(() => {
    if (
      amounts.revenueNum === null ||
      amounts.costNum === null ||
      amounts.laborCostNum === null ||
      amounts.otherCostNum === null
    ) {
      return 0
    }
    return calcNetProfit(
      amounts.revenueNum,
      amounts.costNum,
      amounts.laborCostNum,
      amounts.otherCostNum
    )
  }, [amounts])

  const marginRate = useMemo(() => {
    if (amounts.revenueNum === null || amounts.revenueNum <= 0) return 0
    return calcMarginRate(amounts.revenueNum, netProfit)
  }, [amounts.revenueNum, netProfit])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!event.currentTarget.reportValidity()) return

    if (
      amounts.revenueNum === null ||
      amounts.costNum === null ||
      amounts.laborCostNum === null ||
      amounts.otherCostNum === null
    ) {
      setError('금액 필드에 올바른 숫자를 입력하세요.')
      return
    }

    const input: SettlementInput = {
      date,
      revenue: amounts.revenueNum,
      cost: amounts.costNum,
      laborCost: amounts.laborCostNum,
      otherCost: amounts.otherCostNum,
    }

    const validation = validateSettlementInput(input)
    if (!validation.ok) {
      setError(validation.message)
      return
    }

    const saved = onSave(input)
    if (!saved) return

    if (!editing) {
      setRevenue('')
      setCost('')
      setLaborCost('')
      setOtherCost('')
      setDate(todayString())
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">
          {editing ? '정산 수정' : '일일 정산 입력'}
        </h2>
        {editing && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-sm text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
          >
            취소
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
          날짜
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
            required
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
          매출 (원)
          <input
            type="number"
            min="0"
            step="1"
            value={revenue}
            onChange={(e) => setRevenue(e.target.value)}
            placeholder="0"
            className={inputClass}
            required
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
          원가 (원)
          <input
            type="number"
            min="0"
            step="1"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
          인건비 (원)
          <input
            type="number"
            min="0"
            step="1"
            value={laborCost}
            onChange={(e) => setLaborCost(e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300 sm:col-span-2">
          기타비용 (원)
          <input
            type="number"
            min="0"
            step="1"
            value={otherCost}
            onChange={(e) => setOtherCost(e.target.value)}
            placeholder="임대료, 공과금 등"
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-stone-50 px-4 py-3 dark:bg-stone-900/60">
          <p className="text-sm text-stone-500 dark:text-stone-400">순이익</p>
          <p className={`text-xl font-bold ${netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
            {formatCurrency(netProfit)}
          </p>
        </div>
        <div className="rounded-lg bg-stone-50 px-4 py-3 dark:bg-stone-900/60">
          <p className="text-sm text-stone-500 dark:text-stone-400">마진율</p>
          <p className={`text-xl font-bold ${marginRate >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
            {formatPercent(marginRate)}
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-5 w-full rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-amber-800"
      >
        {editing ? '수정 저장' : '정산 저장'}
      </button>
    </form>
  )
}
