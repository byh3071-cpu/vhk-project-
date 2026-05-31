'use client'

import { useMemo, useState } from 'react'
import { MenuPieChart } from '@/components/charts/MenuPieChart'
import { FormField } from '@/components/form-field'
import { aggregateMenuSales, rankMenus } from '@/lib/calc'
import { formatCurrency, todayString } from '@/lib/format'
import { addMenuSale, deleteMenuSale, loadMenuSales } from '@/lib/storage/menuSales'
import {
  parseAmount,
  validateAmountField,
  validateMenuSaleInput,
  validateRequiredText,
} from '@/lib/validation'
import type { MenuSale } from '@/types/menu'

type Props = {
  onChange: () => void
}

const cardClass =
  'rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800'

function RankList({
  title,
  items,
  valueKey,
}: {
  title: string
  items: { menuName: string; quantity: number; revenue: number }[]
  valueKey: 'quantity' | 'revenue'
}) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-stone-700 dark:text-stone-300">{title}</h4>
      {items.length === 0 ? (
        <p className="text-xs text-stone-400">데이터 없음</p>
      ) : (
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {items.map((m) => (
            <li key={m.menuName}>
              {m.menuName} —{' '}
              {valueKey === 'quantity' ? `${m.quantity}잔` : formatCurrency(m.revenue)}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function MenuTab({ onChange }: Props) {
  const [sales, setSales] = useState<MenuSale[]>(() => loadMenuSales())
  const [date, setDate] = useState(todayString())
  const [menuName, setMenuName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitPrice, setUnitPrice] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const rankings = useMemo(() => {
    const agg = aggregateMenuSales(sales)
    return rankMenus(agg)
  }, [sales])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nextErrors: Record<string, string> = {}
    const nameErr = validateRequiredText(menuName, '메뉴명')
    if (nameErr) nextErrors.menuName = nameErr

    const qtyErr = validateAmountField(quantity, { required: true, min: 1 })
    if (qtyErr) nextErrors.quantity = qtyErr
    else {
      const q = parseAmount(quantity)
      if (q !== null && q < 1) nextErrors.quantity = '수량은 1 이상이어야 합니다.'
    }

    const priceErr = validateAmountField(unitPrice, { required: true, min: 0 })
    if (priceErr) nextErrors.unitPrice = priceErr
    else {
      const p = parseAmount(unitPrice)
      if (p !== null && p <= 0) nextErrors.unitPrice = '단가는 0보다 커야 합니다.'
    }

    const costErr = validateAmountField(unitCost, { required: true, min: 0 })
    if (costErr) nextErrors.unitCost = costErr

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError('입력값을 확인하세요.')
      return
    }

    const qty = parseAmount(quantity)!
    const priceN = parseAmount(unitPrice)!
    const costN = parseAmount(unitCost)!

    const input = {
      date,
      menuName,
      quantity: qty,
      unitPrice: priceN,
      unitCost: costN,
    }
    const msg = validateMenuSaleInput(input)
    if (msg) {
      setError(msg)
      return
    }
    try {
      setSales(addMenuSale(input))
      setMenuName('')
      setQuantity('1')
      setUnitPrice('')
      setUnitCost('')
      setError(null)
      setFieldErrors({})
      onChange()
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장에 실패했습니다.')
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">메뉴 판매 입력</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="날짜" type="date" value={date} onChange={setDate} required />
          <FormField
            label="메뉴명"
            value={menuName}
            onChange={setMenuName}
            onBlur={() => {
              const msg = validateRequiredText(menuName, '메뉴명')
              setFieldErrors((p) => {
                const n = { ...p }
                if (msg) n.menuName = msg
                else delete n.menuName
                return n
              })
            }}
            error={fieldErrors.menuName}
            required
            className="sm:col-span-2"
          />
          <FormField
            label="수량"
            type="number"
            value={quantity}
            onChange={setQuantity}
            onBlur={() => {
              const msg = validateAmountField(quantity, { required: true, min: 1 })
              setFieldErrors((p) => {
                const n = { ...p }
                if (msg) n.quantity = msg
                else delete n.quantity
                return n
              })
            }}
            error={fieldErrors.quantity}
            required
          />
          <FormField
            label="단가"
            type="number"
            value={unitPrice}
            onChange={setUnitPrice}
            onBlur={() => {
              const msg = validateAmountField(unitPrice, { required: true, min: 0 })
              setFieldErrors((p) => {
                const n = { ...p }
                if (msg) n.unitPrice = msg
                else delete n.unitPrice
                return n
              })
            }}
            error={fieldErrors.unitPrice}
            required
          />
          <FormField
            label="원가(단위)"
            type="number"
            value={unitCost}
            onChange={setUnitCost}
            onBlur={() => {
              const msg = validateAmountField(unitCost, { required: true, min: 0 })
              setFieldErrors((p) => {
                const n = { ...p }
                if (msg) n.unitCost = msg
                else delete n.unitCost
                return n
              })
            }}
            error={fieldErrors.unitCost}
            required
          />
        </div>
        {error && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
        >
          추가
        </button>
      </form>

      <section className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">메뉴 매출 비중</h2>
        <MenuPieChart sales={sales} />
      </section>

      <section className={`grid gap-6 sm:grid-cols-3 ${cardClass}`}>
        <RankList title="베스트 (판매량)" items={rankings.bestByQuantity} valueKey="quantity" />
        <RankList title="베스트 (매출)" items={rankings.bestByRevenue} valueKey="revenue" />
        <RankList title="저효율 (판매 저조)" items={rankings.lowPerformers} valueKey="quantity" />
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">판매 기록</h3>
        {sales.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400">기록이 없습니다.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {sales.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded border border-stone-100 px-3 py-2 dark:border-stone-700"
              >
                <span>
                  {s.date} · {s.menuName} ×{s.quantity} ({formatCurrency(s.unitPrice)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSales(deleteMenuSale(s.id))
                    onChange()
                  }}
                  className="text-red-600 hover:underline dark:text-red-400"
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
