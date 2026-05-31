'use client'

import { formatCurrency, formatDate, formatPercent } from '@/lib/format'
import type { Settlement } from '@/types/settlement'

interface SettlementListProps {
  settlements: Settlement[]
  onEdit: (settlement: Settlement) => void
  onDelete: (id: string) => void
}

export default function SettlementList({ settlements, onEdit, onDelete }: SettlementListProps) {
  if (settlements.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-400">
        저장된 정산 내역이 없습니다.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div className="border-b border-stone-200 px-6 py-4 dark:border-stone-700">
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">정산 내역</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">총 {settlements.length}건</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-stone-50 text-stone-600 dark:bg-stone-900/60 dark:text-stone-300">
            <tr>
              <th className="px-4 py-3 font-medium">날짜</th>
              <th className="px-4 py-3 font-medium">매출</th>
              <th className="px-4 py-3 font-medium">원가</th>
              <th className="px-4 py-3 font-medium">인건비</th>
              <th className="px-4 py-3 font-medium">기타</th>
              <th className="px-4 py-3 font-medium">순이익</th>
              <th className="px-4 py-3 font-medium">마진율</th>
              <th className="px-4 py-3 font-medium">관리</th>
            </tr>
          </thead>
          <tbody>
            {settlements.map((item) => (
              <tr key={item.id} className="border-t border-stone-100 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-900/40">
                <td className="px-4 py-3 font-medium text-stone-800 dark:text-stone-100">{formatDate(item.date)}</td>
                <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{formatCurrency(item.revenue)}</td>
                <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{formatCurrency(item.cost)}</td>
                <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{formatCurrency(item.laborCost)}</td>
                <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{formatCurrency(item.otherCost)}</td>
                <td className={`px-4 py-3 font-semibold ${item.netProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {formatCurrency(item.netProfit)}
                </td>
                <td className={`px-4 py-3 ${item.marginRate >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {formatPercent(item.marginRate)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="rounded-md px-2 py-1 text-xs text-amber-700 hover:bg-amber-50"
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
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
    </div>
  )
}
