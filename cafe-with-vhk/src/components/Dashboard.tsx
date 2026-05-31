'use client'

import { useState } from 'react'
import { BepPanel } from '@/components/BepPanel'
import { DailyTab } from '@/components/DailyTab'
import { DataTab } from '@/components/DataTab'
import { MenuTab } from '@/components/MenuTab'
import { MonthlyTab } from '@/components/MonthlyTab'
import { useTheme } from '@/components/ThemeProvider'

type TabId = 'daily' | 'monthly' | 'menu' | 'bep' | 'data'

const TABS: { id: TabId; label: string }[] = [
  { id: 'daily', label: '일별 정산' },
  { id: 'monthly', label: '월별 집계' },
  { id: 'menu', label: '메뉴 분석' },
  { id: 'bep', label: '손익분기점' },
  { id: 'data', label: '데이터' },
]

export function Dashboard() {
  const [tab, setTab] = useState<TabId>('daily')
  const [refresh, setRefresh] = useState(0)
  const { theme, toggleTheme } = useTheme()

  const bump = () => setRefresh((k) => k + 1)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-amber-900 dark:text-amber-400">
            카페 운영 대시보드
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            localStorage · Goal 0–7
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-600 dark:hover:bg-stone-800"
          aria-label="테마 전환"
        >
          {theme === 'dark' ? '라이트 모드' : '다크 모드'}
        </button>
      </header>

      <nav className="mb-6 flex flex-wrap gap-2 border-b border-stone-200 pb-2 dark:border-stone-700">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.id
                ? 'bg-amber-600 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'daily' && <DailyTab key={`daily-${refresh}`} onChange={bump} />}
      {tab === 'monthly' && <MonthlyTab key={`monthly-${refresh}`} />}
      {tab === 'menu' && <MenuTab key={`menu-${refresh}`} onChange={bump} />}
      {tab === 'bep' && <BepPanel />}
      {tab === 'data' && <DataTab key={`data-${refresh}`} onChange={bump} />}
    </div>
  )
}
