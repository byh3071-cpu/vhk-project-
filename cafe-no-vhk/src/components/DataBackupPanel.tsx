'use client'

import { useRef, useState } from 'react'
import {
  detectCsvType,
  downloadCsv,
  exportMenuSalesCsv,
  exportSettlementsCsv,
  parseMenuSalesCsv,
  parseSettlementsCsv,
  type CsvImportMode,
} from '@/lib/csvData'
import { storageErrorMessage } from '@/lib/errors'
import { getMenuSales, importMenuSales } from '@/lib/menuStorage'
import { getSettlements, importSettlements } from '@/lib/storage'

interface DataBackupPanelProps {
  onDataChange: () => void
}

export default function DataBackupPanel({ onDataChange }: DataBackupPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [importMode, setImportMode] = useState<CsvImportMode>('merge')
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])

  const handleExportSettlements = () => {
    const data = getSettlements()
    downloadCsv('cafe-settlements.csv', exportSettlementsCsv(data))
    setStatus({ type: 'success', message: `정산 ${data.length}건을 CSV로보냈습니다.` })
    setImportErrors([])
  }

  const handleExportMenus = () => {
    const data = getMenuSales()
    downloadCsv('cafe-menu-sales.csv', exportMenuSalesCsv(data))
    setStatus({ type: 'success', message: `메뉴 판매 ${data.length}건을 CSV로보냈습니다.` })
    setImportErrors([])
  }

  const handleImportClick = () => {
    setStatus(null)
    setImportErrors([])
    fileRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const type = detectCsvType(text)

      if (type === 'unknown') {
        setStatus({
          type: 'error',
          message: 'CSV 형식을 인식하지 못했습니다. 정산 또는 메뉴 판매 헤더를 확인하세요.',
        })
        return
      }

      if (type === 'settlements') {
        const parsed = parseSettlementsCsv(text)
        if (!parsed.ok || !parsed.data) {
          setImportErrors(parsed.ok ? [] : parsed.errors)
          setStatus({ type: 'error', message: '정산 CSV 가져오기에 실패했습니다.' })
          return
        }

        if (
          importMode === 'replace' &&
          !window.confirm('기존 정산 데이터를 모두 교체합니다. 계속할까요?')
        ) {
          return
        }

        const result = importSettlements(parsed.data, importMode)
        if (!result.ok) {
          setStatus({ type: 'error', message: storageErrorMessage(result.error) })
          return
        }

        onDataChange()
        setStatus({ type: 'success', message: `정산 ${result.count}건을 가져왔습니다.` })
        setImportErrors([])
        return
      }

      const parsed = parseMenuSalesCsv(text)
      if (!parsed.ok || !parsed.data) {
        setImportErrors(parsed.ok ? [] : parsed.errors)
        setStatus({ type: 'error', message: '메뉴 판매 CSV 가져오기에 실패했습니다.' })
        return
      }

      if (
        importMode === 'replace' &&
        !window.confirm('기존 메뉴 판매 데이터를 모두 교체합니다. 계속할까요?')
      ) {
        return
      }

      const result = importMenuSales(parsed.data, importMode)
      if (!result.ok) {
        setStatus({ type: 'error', message: storageErrorMessage(result.error) })
        return
      }

      onDataChange()
      setStatus({ type: 'success', message: `메뉴 판매 ${result.count}건을 가져왔습니다.` })
      setImportErrors([])
    } catch {
      setStatus({ type: 'error', message: '파일을 읽는 중 오류가 발생했습니다.' })
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">데이터보내기</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          localStorage 데이터를 CSV로 백업합니다. 기존 JSON 구조는 그대로 유지됩니다.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportSettlements}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800"
          >
            정산 CSV보내기
          </button>
          <button
            type="button"
            onClick={handleExportMenus}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            메뉴 판매 CSV보내기
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <h2 className="text-lg font-semibold text-stone-800 dark:text-stone-100">데이터 가져오기</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          CSV 헤더로 정산/메뉴 파일을 자동 구분합니다.
        </p>

        <fieldset className="mt-4 flex flex-wrap gap-4 text-sm text-stone-600 dark:text-stone-300">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'merge'}
              onChange={() => setImportMode('merge')}
            />
            병합 (정산: 같은 날짜 덮어쓰기 / 메뉴: 추가)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'replace'}
              onChange={() => setImportMode('replace')}
            />
            전체 교체
          </label>
        </fieldset>

        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleFileChange}
        />

        <button
          type="button"
          onClick={handleImportClick}
          className="mt-4 rounded-lg border border-amber-700 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
        >
          CSV 파일 선택
        </button>

        {status && (
          <p
            className={`mt-4 text-sm ${status.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
            role="alert"
          >
            {status.message}
          </p>
        )}

        {importErrors.length > 0 && (
          <ul className="mt-3 max-h-40 overflow-y-auto rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {importErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-600 dark:border-stone-600 dark:bg-stone-900/50 dark:text-stone-400">
        <p className="font-medium text-stone-700 dark:text-stone-300">CSV 형식</p>
        <p className="mt-2 font-mono text-xs">date,revenue,cost,laborCost,otherCost</p>
        <p className="mt-1 font-mono text-xs">date,menuName,quantity,unitPrice,unitCost</p>
      </section>
    </div>
  )
}
