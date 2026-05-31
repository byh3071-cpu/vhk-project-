'use client'

import { useState } from 'react'
import { RevenueChart } from '@/components/charts/RevenueChart'
import { FormField } from '@/components/form-field'
import { calcNetProfit, calcMarginRate } from '@/lib/calc'
import { formatCurrency, formatPercent, todayString } from '@/lib/format'
import { deleteSettlement, loadSettlements, upsertSettlement } from '@/lib/storage/settlements'
import {
  parseAmount,
  validateAmountField,
  validateSettlementInput,
} from '@/lib/validation'
import type { Settlement } from '@/types/settlement'

type Props = {
  onChange: () => void
}

type FieldKey = 'revenue' | 'cost' | 'laborCost' | 'otherCost'

const cardClass =
  'rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800'

export function DailyTab({ onChange }: Props) {
  const [list, setList] = useState<Settlement[]>(() => loadSettlements())
  const [date, setDate] = useState(todayString())
  const [revenue, setRevenue] = useState('')
  const [cost, setCost] = useState('')
  const [laborCost, setLaborCost] = useState('')
  const [otherCost, setOtherCost] = useState('')
  const [editingId, setEditingId] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({})

  const previewRevenue = parseAmount(revenue) ?? 0
  const previewCost = parseAmount(cost) ?? 0
  const previewLabor = parseAmount(laborCost) ?? 0
  const previewOther = parseAmount(otherCost) ?? 0
  const previewNet = calcNetProfit({
    revenue: previewRevenue,
    cost: previewCost,
    laborCost: previewLabor,
    otherCost: previewOther,
  })
  const previewMargin = calcMarginRate(previewRevenue, previewNet)

  function validateField(key: FieldKey, value: string, min?: number): string | null {
    if (key === 'revenue') {
      const base = validateAmountField(value, { required: true, min: 0 })
      if (base) return base
      const n = parseAmount(value)
      if (n !== null && n <= 0) return '매출은 0보다 커야 합니다.'
      return null
    }
    return validateAmountField(value, { required: true, min: min ?? 0 })
  }

  function blurField(key: FieldKey, value: string) {
    const msg = validateField(key, value, 0)
    setFieldErrors((prev) => {
      const next = { ...prev }
      if (msg) next[key] = msg
      else delete next[key]
      return next
    })
  }

  function resetForm() {
    setDate(todayString())
    setRevenue('')
    setCost('')
    setLaborCost('')
    setOtherCost('')
    setEditingId(undefined)
    setError(null)
    setFieldErrors({})
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const keys: FieldKey[] = ['revenue', 'cost', 'laborCost', 'otherCost']
    const values = { revenue, cost, laborCost, otherCost }
    const nextErrors: Partial<Record<FieldKey, string>> = {}
    for (const key of keys) {
      const msg = validateField(key, values[key])
      if (msg) nextErrors[key] = msg
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError('입력값을 확인하세요.')
      return
    }

    const revenueN = parseAmount(revenue)!
    const costN = parseAmount(cost)!
    const laborN = parseAmount(laborCost)!
    const otherN = parseAmount(otherCost)!

    const input = {
      date,
      revenue: revenueN,
      cost: costN,
      laborCost: laborN,
      otherCost: otherN,
    }
    const msg = validateSettlementInput(input)
    if (msg) {
      setError(msg)
      return
    }
    try {
      const next = upsertSettlement(input, editingId)
      setList(next)
      resetForm()
      onChange()
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장에 실패했습니다.')
    }
  }

  function startEdit(s: Settlement) {
    setEditingId(s.id)
    setDate(s.date)
    setRevenue(String(s.revenue))
    setCost(String(s.cost))
    setLaborCost(String(s.laborCost))
    setOtherCost(String(s.otherCost))
    setError(null)
    setFieldErrors({})
  }

  function handleDelete(id: string) {
    if (!confirm('이 정산을 삭제할까요?')) return
    setList(deleteSettlement(id))
    onChange()
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">일별 정산 입력</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="날짜"
            type="date"
            value={date}
            onChange={setDate}
            required
          />
          <FormField
            label="매출"
            type="number"
            value={revenue}
            onChange={setRevenue}
            onBlur={() => blurField('revenue', revenue)}
            error={fieldErrors.revenue}
            required
          />
          <FormField
            label="원가"
            type="number"
            value={cost}
            onChange={setCost}
            onBlur={() => blurField('cost', cost)}
            error={fieldErrors.cost}
            required
          />
          <FormField
            label="인건비"
            type="number"
            value={laborCost}
            onChange={setLaborCost}
            onBlur={() => blurField('laborCost', laborCost)}
            error={fieldErrors.laborCost}
            required
          />
          <FormField
            label="기타비용"
            type="number"
            value={otherCost}
            onChange={setOtherCost}
            onBlur={() => blurField('otherCost', otherCost)}
            error={fieldErrors.otherCost}
            required
          />
        </div>

        <div className="mt-4 rounded-lg bg-amber-50 p-4 text-sm dark:bg-amber-950/40">
          <p>
            순이익: <strong>{formatCurrency(previewNet)}</strong>
          </p>
          <p className="mt-1">
            마진율: <strong>{formatPercent(previewMargin)}</strong>
          </p>
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            {editingId ? '수정 저장' : '저장'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm dark:border-stone-600"
            >
              취소
            </button>
          )}
        </div>
      </form>

      <section className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">매출 추이</h2>
        <RevenueChart settlements={list} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">정산 목록</h2>
        {list.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400">저장된 정산이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-700">
            <table className="w-full text-sm">
              <thead className="bg-stone-100 text-left dark:bg-stone-800">
                <tr>
                  <th className="px-3 py-2">날짜</th>
                  <th className="px-3 py-2">매출</th>
                  <th className="px-3 py-2">순이익</th>
                  <th className="px-3 py-2">마진율</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} className="border-t border-stone-100 dark:border-stone-700">
                    <td className="px-3 py-2">{s.date}</td>
                    <td className="px-3 py-2">{formatCurrency(s.revenue)}</td>
                    <td className="px-3 py-2">{formatCurrency(s.netProfit)}</td>
                    <td className="px-3 py-2">{formatPercent(s.marginRate)}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(s)}
                        className="mr-2 text-amber-700 hover:underline dark:text-amber-400"
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        className="text-red-600 hover:underline dark:text-red-400"
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
