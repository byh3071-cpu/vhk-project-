'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BepCalculator from '@/components/BepCalculator'
import DataBackupPanel from '@/components/DataBackupPanel'
import MenuPanel from '@/components/MenuPanel'
import MonthlySummary from '@/components/MonthlySummary'
import RevenueChart from '@/components/RevenueChart'
import SettlementForm from '@/components/SettlementForm'
import SettlementList from '@/components/SettlementList'
import ThemeToggle from '@/components/ThemeToggle'
import { settlementSaveErrorMessage } from '@/lib/errors'
import { formatCurrency, formatPercent } from '@/lib/format'
import { deleteSettlement, getSettlements, saveSettlement } from '@/lib/storage'
import type { Settlement, SettlementInput } from '@/types/settlement'

type TabId = 'daily' | 'monthly' | 'menu' | 'bep' | 'data'

const TABS: { id: TabId; label: string }[] = [
  { id: 'daily', label: '일별 정산' },
  { id: 'monthly', label: '월별 집계' },
  { id: 'menu', label: '메뉴 분석' },
  { id: 'bep', label: '손익분기점' },
  { id: 'data', label: '데이터' },
]

export default function Dashboard() {
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [editing, setEditing] = useState<Settlement | null>(null)
  const [activeTab, setActiveTab] = useState<TabId>('daily')
  const [mounted, setMounted] = useState(false)
  const [menuRefreshKey, setMenuRefreshKey] = useState(0)
  const formRef = useRef<HTMLDivElement>(null)

  const refresh = useCallback(() => {
    setSettlements(getSettlements())
  }, [])

  useEffect(() => {
    refresh()
    setMounted(true)
  }, [refresh])

  const summary = useMemo(() => {
    const totalRevenue = settlements.reduce((sum, item) => sum + item.revenue, 0)
    const totalNetProfit = settlements.reduce((sum, item) => sum + item.netProfit, 0)
    const avgMargin =
      totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0
    return { totalRevenue, totalNetProfit, avgMargin, count: settlements.length }
  }, [settlements])

  const handleSave = (input: SettlementInput): boolean => {
    const result = saveSettlement(input, editing?.id)

    if (!result.ok) {
      window.alert(settlementSaveErrorMessage(result.error))
      return false
    }

    refresh()
    setEditing(null)
    return true
  }

  const handleEdit = (settlement: Settlement) => {
    setActiveTab('daily')
    setEditing(settlement)
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const handleDelete = (id: string) => {
    if (!window.confirm('이 정산 내역을 삭제할까요?')) return
    const result = deleteSettlement(id)
    if (!result.ok) {
      window.alert(settlementSaveErrorMessage(result.error))
      return
    }
    if (editing?.id === id) setEditing(null)
    refresh()
  }

  const handleDataChange = () => {
    refresh()
    setMenuRefreshKey((key) => key + 1)
  }

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 text-stone-500 dark:bg-stone-950 dark:text-stone-400">
        불러오는 중...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-100 dark:bg-stone-950">
      <header className="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-stone-900 dark:text-stone-50">카페 운영 대시보드</h1>
              <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
                정산 · 월별 분석 · 메뉴 · 손익분기점 · 백업
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                localStorage
              </span>
            </div>
          </div>

          <nav className="mt-4 flex gap-1 overflow-x-auto">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? 'bg-amber-700 text-white'
                    : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {activeTab === 'daily' && (
          <>
            <section className="grid gap-4 sm:grid-cols-4">
              {[
                { label: '누적 매출', value: formatCurrency(summary.totalRevenue), tone: 'text-stone-900 dark:text-stone-50' },
                {
                  label: '누적 순이익',
                  value: formatCurrency(summary.totalNetProfit),
                  tone: summary.totalNetProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500',
                },
                {
                  label: '평균 마진율',
                  value: formatPercent(summary.avgMargin),
                  tone: summary.avgMargin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500',
                },
                { label: '정산 일수', value: `${summary.count}일`, tone: 'text-stone-900 dark:text-stone-50' },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-800"
                >
                  <p className="text-sm text-stone-500 dark:text-stone-400">{card.label}</p>
                  <p className={`mt-1 text-xl font-bold ${card.tone}`}>{card.value}</p>
                </div>
              ))}
            </section>

            <div ref={formRef} className="grid gap-6 lg:grid-cols-2">
              <SettlementForm
                onSave={handleSave}
                editing={editing}
                onCancelEdit={() => setEditing(null)}
              />
              <RevenueChart settlements={settlements} />
            </div>

            <SettlementList
              settlements={settlements}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </>
        )}

        {activeTab === 'monthly' && <MonthlySummary settlements={settlements} />}
        {activeTab === 'menu' && <MenuPanel refreshKey={menuRefreshKey} />}
        {activeTab === 'bep' && <BepCalculator settlements={settlements} />}
        {activeTab === 'data' && <DataBackupPanel onDataChange={handleDataChange} />}
      </main>
    </div>
  )
}
