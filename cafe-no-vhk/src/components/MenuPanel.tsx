'use client'

import { useEffect, useMemo, useState } from 'react'
import MenuShareChart from '@/components/MenuShareChart'
import { analyzeMenus } from '@/lib/calculations'
import { storageErrorMessage } from '@/lib/errors'
import { formatCurrency, formatDate, formatPercent, todayString } from '@/lib/format'
import { deleteMenuSale, getMenuSales, saveMenuSale } from '@/lib/menuStorage'
import { parseAmountInput, validateMenuSaleInput } from '@/lib/validation'
import type { MenuSale, MenuSaleInput } from '@/types/menu'

interface MenuPanelProps {
  refreshKey?: number
}

const inputClass =
  'rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:focus:ring-amber-900/40'

export default function MenuPanel({ refreshKey = 0 }: MenuPanelProps) {
  const [sales, setSales] = useState<MenuSale[]>([])
  const [editing, setEditing] = useState<MenuSale | null>(null)
  const [date, setDate] = useState(todayString())
  const [menuName, setMenuName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [error, setError] = useState('')

  const refresh = () => setSales(getMenuSales())

  useEffect(() => {
    refresh()
  }, [refreshKey])

  useEffect(() => {
    if (editing) {
      setDate(editing.date)
      setMenuName(editing.menuName)
      setQuantity(String(editing.quantity))
      setUnitPrice(String(editing.unitPrice))
      setUnitCost(String(editing.unitCost))
    } else {
      setDate(todayString())
      setMenuName('')
      setQuantity('')
      setUnitPrice('')
      setUnitCost('')
    }
    setError('')
  }, [editing])

  const stats = useMemo(() => analyzeMenus(sales), [sales])
  const bestsellers = stats.slice(0, 3)
  const lowEfficiency = [...stats]
    .filter((item) => item.totalQuantity > 0)
    .sort((a, b) => a.marginRate - b.marginRate)
    .slice(0, 3)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const qty = parseAmountInput(quantity)
    const price = parseAmountInput(unitPrice)
    const cost = parseAmountInput(unitCost)

    if (qty === null || price === null || cost === null) {
      setError('숫자 필드에 올바른 값을 입력하세요.')
      return
    }

    const input: MenuSaleInput = {
      date,
      menuName: menuName.trim(),
      quantity: qty,
      unitPrice: price,
      unitCost: cost,
    }

    const validation = validateMenuSaleInput(input)
    if (!validation.ok) {
      setError(validation.message)
      return
    }

    const result = saveMenuSale(input, editing?.id)
    if (!result.ok) {
      if (result.error === 'NOT_FOUND') {
        setError('수정할 판매 기록을 찾을 수 없습니다.')
      } else {
        setError(storageErrorMessage(result.error))
      }
      return
    }

    refresh()
    setEditing(null)
  }

  const handleDelete = (id: string) => {
    if (!window.confirm('이 판매 기록을 삭제할까요?')) return
    const result = deleteMenuSale(id)
    if (!result.ok) {
      setError(storageErrorMessage(result.error))
      return
    }
    if (editing?.id === id) setEditing(null)
    refresh()
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800"
      >
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">
          {editing ? '메뉴 판매 수정' : '메뉴 판매 입력'}
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            메뉴명
            <input
              type="text"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              placeholder="아메리카노"
              className={inputClass}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
            판매 수량
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={inputClass}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
            판매 단가 (원)
            <input
              type="number"
              min="0"
              step="1"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className={inputClass}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-stone-600 dark:text-stone-300">
            원가 단가 (원)
            <input
              type="number"
              min="0"
              step="1"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800"
          >
            {editing ? '수정 저장' : '저장'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              취소
            </button>
          )}
        </div>
      </form>

      <MenuShareChart sales={sales} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
          <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">베스트셀러 TOP 3</h3>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">판매량 기준</p>
          {bestsellers.length === 0 ? (
            <p className="mt-4 text-sm text-stone-400">데이터 없음</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {bestsellers.map((item, index) => (
                <li key={item.menuName} className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 dark:bg-stone-900/60">
                  <div>
                    <span className="mr-2 text-xs font-bold text-amber-700 dark:text-amber-400">#{index + 1}</span>
                    <span className="font-medium text-stone-800 dark:text-stone-100">{item.menuName}</span>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold">{item.totalQuantity}잔</p>
                    <p className="text-stone-500 dark:text-stone-400">{formatCurrency(item.totalRevenue)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
          <h3 className="font-semibold text-red-600 dark:text-red-400">저효율 메뉴 TOP 3</h3>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">마진율 하위</p>
          {lowEfficiency.length === 0 ? (
            <p className="mt-4 text-sm text-stone-400">데이터 없음</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {lowEfficiency.map((item) => (
                <li key={item.menuName} className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 dark:bg-stone-900/60">
                  <span className="font-medium text-stone-800 dark:text-stone-100">{item.menuName}</span>
                  <div className="text-right text-sm">
                    <p className="font-semibold text-red-500">{formatPercent(item.marginRate)}</p>
                    <p className="text-stone-500 dark:text-stone-400">
                      {item.totalQuantity}잔 · {formatCurrency(item.totalRevenue)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <div className="border-b border-stone-200 px-6 py-4 dark:border-stone-700">
          <h3 className="font-semibold text-stone-800 dark:text-stone-100">판매 기록</h3>
        </div>
        {sales.length === 0 ? (
          <p className="p-6 text-sm text-stone-500 dark:text-stone-400">저장된 판매 기록이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-stone-50 text-stone-600 dark:bg-stone-900/60 dark:text-stone-300">
                <tr>
                  <th className="px-4 py-3">날짜</th>
                  <th className="px-4 py-3">메뉴</th>
                  <th className="px-4 py-3">수량</th>
                  <th className="px-4 py-3">매출</th>
                  <th className="px-4 py-3">관리</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((item) => (
                  <tr key={item.id} className="border-t border-stone-100 dark:border-stone-700">
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{formatDate(item.date)}</td>
                    <td className="px-4 py-3 font-medium text-stone-800 dark:text-stone-100">{item.menuName}</td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{item.quantity}</td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          className="text-xs text-amber-700 hover:underline dark:text-amber-400"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="text-xs text-red-600 hover:underline dark:text-red-400"
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
